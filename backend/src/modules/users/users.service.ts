import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { ROLES, type Role } from '../../common/types/auth.types';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { paginate, offsetOf } from '../../common/dto/pagination.dto';
import { hashPassword } from '../../common/utils/password.util';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../../infra/mail/mail.service';
import { AppConfigService } from '../../config/app-config.service';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { User, type UserDocument } from './schemas/user.schema';
import { toUserResponse, displayName, type UserResponse } from './users.mapper';
import type { CreateStaffDto } from './dto/create-staff.dto';
import type { UpdateStaffDto } from './dto/update-staff.dto';
import type { UpdateCustomerDto } from './dto/update-customer.dto';
import type { QueryUsersDto } from './dto/query-users.dto';

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly audit: AuditService,
    private readonly mail: MailService,
    private readonly config: AppConfigService,
    private readonly loyalty: LoyaltyService,
  ) {}

  async findByLogin(
    login: string,
    withPassword = false,
  ): Promise<UserDocument | null> {
    const query = this.userModel.findOne({
      login: login.trim().toLowerCase(),
      role: { $in: [ROLES.ADMIN, ROLES.STAFF] },
    });
    if (withPassword) query.select('+passwordHash');
    return query.exec();
  }

  async findByEmail(
    email: string,
    withPassword = false,
  ): Promise<UserDocument | null> {
    const query = this.userModel.findOne({ email: email.trim().toLowerCase() });
    if (withPassword) query.select('+passwordHash');
    return query.exec();
  }

  async findById(id: string): Promise<UserDocument> {
    if (!isValidObjectId(id))
      throw new NotFoundException('Пользователь не найден');
    const user = await this.userModel.findById(id).exec();
    if (!user) throw new NotFoundException('Пользователь не найден');
    return user;
  }

  async touchLogin(id: string): Promise<void> {
    await this.userModel
      .updateOne({ _id: id }, { $set: { lastLoginAt: new Date() } })
      .exec();
  }

  async list(query: QueryUsersDto) {
    const filter: Record<string, unknown> = {};
    if (query.role) filter.role = query.role;
    else filter.role = { $in: [ROLES.ADMIN, ROLES.STAFF] };
    if (query.isActive !== undefined) filter.isActive = query.isActive;

    if (query.search) {
      const rx = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [
        { login: rx },
        { email: rx },
        { firstName: rx },
        { lastName: rx },
        { phone: rx },
      ];
    }

    const [items, total] = await Promise.all([
      this.userModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(offsetOf(query))
        .limit(query.limit)
        .exec(),
      this.userModel.countDocuments(filter).exec(),
    ]);

    return paginate(items.map(toUserResponse), total, query.page, query.limit);
  }

  async createStaff(
    dto: CreateStaffDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<UserResponse> {
    const login = dto.login.trim().toLowerCase();
    const existing = await this.userModel.findOne({ login }).exec();
    if (existing) throw new ConflictException('Логин уже занят');

    const user = await this.userModel.create({
      role: ROLES.STAFF,
      login,
      email: dto.email ? dto.email.trim().toLowerCase() : undefined,
      passwordHash: await hashPassword(dto.password),
      firstName: dto.firstName,
      lastName: dto.lastName,
      middleName: dto.middleName,
      phone: dto.phone,
      permissions: dto.permissions ?? [],
      isActive: true,
    });

    await this.audit.record({
      actor,
      action: 'user.create',
      entity: 'user',
      entityId: user._id.toString(),
      meta: { login, permissions: dto.permissions ?? [] },
      ...meta,
    });

    return toUserResponse(user);
  }

  async updateStaff(
    id: string,
    dto: UpdateStaffDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<UserResponse> {
    const user = await this.findById(id);
    if (user.role === ROLES.CUSTOMER) {
      throw new BadRequestException(
        'Это клиент, используйте редактирование клиента',
      );
    }

    if (dto.login && dto.login.trim().toLowerCase() !== user.login) {
      const taken = await this.userModel
        .findOne({ login: dto.login.trim().toLowerCase() })
        .exec();
      if (taken) throw new ConflictException('Логин уже занят');
      user.login = dto.login.trim().toLowerCase();
    }
    if (dto.email !== undefined) {
      user.email = dto.email ? dto.email.trim().toLowerCase() : undefined;
    }
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.middleName !== undefined) user.middleName = dto.middleName;
    if (dto.phone !== undefined) user.phone = dto.phone;
    if (dto.permissions !== undefined) {
      if (user.role === ROLES.ADMIN) {
        throw new BadRequestException('Права администратора изменить нельзя');
      }
      user.permissions = dto.permissions;
    }
    if (dto.password) {
      user.passwordHash = await hashPassword(dto.password);
    }
    if (dto.isActive !== undefined) {
      if (!dto.isActive && user.role === ROLES.ADMIN) {
        await this.assertNotLastAdmin(user);
      }
      user.isActive = dto.isActive;
    }

    await user.save();
    await this.audit.record({
      actor,
      action: 'user.update',
      entity: 'user',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return toUserResponse(user);
  }

  async deactivateStaff(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    if (id === actor.id)
      throw new BadRequestException(
        'Нельзя деактивировать собственную учётную запись',
      );
    const user = await this.findById(id);
    if (user.role === ROLES.CUSTOMER)
      throw new BadRequestException('Это клиент');
    if (user.role === ROLES.ADMIN) await this.assertNotLastAdmin(user);
    user.isActive = false;
    await user.save();
    await this.audit.record({
      actor,
      action: 'user.deactivate',
      entity: 'user',
      entityId: id,
      ...meta,
    });
  }

  async listCustomers(query: QueryUsersDto) {
    return this.list({ ...query, role: ROLES.CUSTOMER });
  }

  async updateCustomer(
    id: string,
    dto: UpdateCustomerDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<UserResponse> {
    const user = await this.findById(id);
    if (user.role !== ROLES.CUSTOMER) {
      throw new BadRequestException('Пользователь не является клиентом');
    }

    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.middleName !== undefined) user.middleName = dto.middleName;
    if (dto.phone !== undefined) user.phone = dto.phone;
    if (dto.deliveryAddress !== undefined)
      user.deliveryAddress = dto.deliveryAddress;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;

    if (dto.loyaltyCardId !== undefined) {
      const card = await this.loyalty.getById(dto.loyaltyCardId);
      user.loyaltyCardId = card._id;
      user.loyaltyMember = true;
    }

    if (dto.loyaltyCardNumber !== undefined) {
      const card = dto.loyaltyCardNumber.trim();
      const changed = card !== (user.loyaltyCardNumber ?? '');
      user.loyaltyCardNumber = card || undefined;
      if (changed && card) {
        user.loyaltyMember = dto.loyaltyMember ?? true;
      }
    }
    if (dto.loyaltyMember !== undefined) {
      user.loyaltyMember = dto.loyaltyMember;
      if (dto.loyaltyMember && !user.loyaltyCardNumber) {
        throw new BadRequestException(
          'Для участия в программе лояльности укажите номер карты',
        );
      }
    }

    await user.save();

    if (dto.loyaltyCardNumber && user.email && user.loyaltyCardNumber) {
      await this.mail.sendLoyaltyCard(
        user.email,
        user.loyaltyCardNumber,
        displayName(user),
      );
    }

    await this.audit.record({
      actor,
      action: 'customer.update',
      entity: 'user',
      entityId: id,
      meta: {
        fields: Object.keys(dto),
        loyaltyCardNumber: user.loyaltyCardNumber ?? null,
      },
      ...meta,
    });
    return toUserResponse(user);
  }

  async findCustomersByIds(ids: string[]): Promise<UserDocument[]> {
    return this.userModel.find({ _id: { $in: ids } }).exec();
  }

  /** Создаёт главного администратора из .env, если в базе ещё нет ни одного. */
  async ensureAdminSeed(): Promise<{ created: boolean }> {
    const admins = await this.userModel
      .countDocuments({ role: ROLES.ADMIN })
      .exec();
    if (admins > 0) return { created: false };

    const { login, password, email } = this.config.admin;
    await this.userModel.create({
      role: ROLES.ADMIN,
      login: login.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      passwordHash: await hashPassword(password),
      firstName: 'Главный',
      lastName: 'Администратор',
      permissions: [],
      isActive: true,
      emailVerifiedAt: new Date(),
    });
    this.logger.log(
      `Создан главный администратор «${login}» (пароль из ADMIN_PASSWORD)`,
    );
    return { created: true };
  }

  private async assertNotLastAdmin(user: UserDocument): Promise<void> {
    if (user.role !== ROLES.ADMIN) return;
    const activeAdmins = await this.userModel
      .countDocuments({
        role: ROLES.ADMIN,
        isActive: true,
        _id: { $ne: user._id },
      })
      .exec();
    if (activeAdmins === 0) {
      throw new BadRequestException(
        'Нельзя оставить систему без активного администратора',
      );
    }
  }

  async countByRole(role: Role): Promise<number> {
    return this.userModel.countDocuments({ role }).exec();
  }
}
