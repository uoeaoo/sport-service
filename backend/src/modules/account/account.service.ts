import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { hashPassword } from '../../common/utils/password.util';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { AuditService } from '../audit/audit.service';
import { CodesService } from '../auth/codes.service';
import { CODE_PURPOSES } from '../auth/schemas/verification-code.schema';
import {
  RefreshToken,
  type RefreshTokenDocument,
} from '../auth/schemas/refresh-token.schema';
import { UsersService } from '../users/users.service';
import type { UserDocument } from '../users/schemas/user.schema';
import { toUserResponse } from '../users/users.mapper';
import type {
  ConfirmEmailChangeDto,
  UpdateAccountDto,
} from './dto/account.dto';

@Injectable()
export class AccountService {
  constructor(
    private readonly users: UsersService,
    private readonly codes: CodesService,
    private readonly audit: AuditService,
    @InjectModel(RefreshToken.name)
    private readonly tokenModel: Model<RefreshTokenDocument>,
  ) {}

  async me(userId: string) {
    return toUserResponse(await this.users.findById(userId));
  }

  async update(
    userId: string,
    dto: UpdateAccountDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const user = await this.users.findById(userId);
    if (dto.firstName !== undefined) user.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) user.lastName = dto.lastName.trim();
    if (dto.middleName !== undefined) user.middleName = dto.middleName.trim();
    if (dto.phone !== undefined) user.phone = dto.phone.trim();
    if (dto.deliveryAddress !== undefined) {
      user.deliveryAddress = dto.deliveryAddress.trim();
    }
    if (dto.legalAddress !== undefined) {
      user.legalAddress = dto.legalAddress.trim();
    }
    if (dto.company !== undefined) {
      user.company = {
        name: dto.company.name ?? '',
        inn: dto.company.inn ?? '',
        kpp: dto.company.kpp ?? '',
        ogrn: dto.company.ogrn ?? '',
        legalAddress: dto.company.legalAddress ?? '',
        bankName: dto.company.bankName ?? '',
        bik: dto.company.bik ?? '',
        account: dto.company.account ?? '',
      };
    }
    await user.save();

    await this.audit.record({
      actor,
      action: 'account.update',
      entity: 'user',
      entityId: userId,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return toUserResponse(user);
  }

  async requestEmailChange(
    userId: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const user = await this.users.findById(userId);
    if (!user.email) {
      throw new BadRequestException('У аккаунта нет почты');
    }
    await this.codes.issueEmailCode(user.email, CODE_PURPOSES.EMAIL_CHANGE);
    await this.audit.record({
      actor,
      action: 'account.email.change.request',
      entity: 'user',
      entityId: userId,
      ...meta,
    });
    return {
      message: `Код подтверждения отправлен на текущую почту ${user.email}`,
    };
  }

  async confirmEmailChange(
    userId: string,
    dto: ConfirmEmailChangeDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const user = await this.users.findById(userId);
    if (!user.email) {
      throw new BadRequestException('У аккаунта нет почты');
    }
    await this.codes.verifyEmailCode(
      user.email,
      CODE_PURPOSES.EMAIL_CHANGE,
      dto.code,
    );

    const email = dto.newEmail.trim().toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing && existing._id.toString() !== userId) {
      throw new ConflictException('Эта почта уже используется');
    }

    user.email = email;
    user.emailVerifiedAt = new Date();
    await user.save();
    await this.audit.record({
      actor,
      action: 'account.email.change',
      entity: 'user',
      entityId: userId,
      meta: { email },
      ...meta,
    });
    return toUserResponse(user);
  }

  async deleteAccount(
    userId: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const user: UserDocument = await this.users.findById(userId);
    user.firstName = 'Удалён';
    user.lastName = '';
    user.middleName = '';
    user.phone = undefined;
    user.email = undefined;
    user.deliveryAddress = undefined;
    user.legalAddress = null;
    user.company = null;
    user.isActive = false;
    user.isDeleted = true;
    user.deletedAt = new Date();
    user.passwordHash = await hashPassword(randomUUID());
    user.personalDataConsent = false;
    await user.save();
    await this.tokenModel
      .updateMany(
        { userId: user._id, revokedAt: null },
        { revokedAt: new Date() },
      )
      .exec();
    await this.audit.record({
      actor,
      action: 'account.delete',
      category: 'CONSENT',
      entity: 'user',
      entityId: userId,
      meta: { deleted: true, ordersRetained: true },
      ...meta,
    });
    return { message: 'Аккаунт удалён' };
  }
}
