import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ROLES, type AuthenticatedUser } from '../../common/types/auth.types';
import { hashPassword, verifyPassword } from '../../common/utils/password.util';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import { AuditService } from '../audit/audit.service';
import { AUDIT_CATEGORIES } from '../audit/schemas/audit-log.schema';
import { AppConfigService } from '../../config/app-config.service';
import { LegalService } from '../legal/legal.service';
import { UsersService } from '../users/users.service';
import {
  toUserResponse,
  displayName,
  type UserResponse,
} from '../users/users.mapper';
import { User, type UserDocument } from '../users/schemas/user.schema';
import { CodesService } from './codes.service';
import { TokenService, type AuthTokens } from './token.service';
import { CODE_PURPOSES } from './schemas/verification-code.schema';
import type {
  CustomerLoginDto,
  CustomerRegisterDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  StaffLoginDto,
  VerifyEmailCodeDto,
} from './dto/auth.dto';

export interface AuthResponse extends AuthTokens {
  user: UserResponse;
}

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly users: UsersService,
    private readonly codes: CodesService,
    private readonly tokens: TokenService,
    private readonly audit: AuditService,
    private readonly config: AppConfigService,
    private readonly legal: LegalService,
  ) {}

  // ---------------------------------------------------------------------------
  // Персонал админки
  // ---------------------------------------------------------------------------

  async staffLogin(
    dto: StaffLoginDto,
    meta: RequestMeta,
  ): Promise<AuthResponse> {
    const user = await this.users.findByLogin(dto.login, true);
    const passwordValid = user
      ? await verifyPassword(dto.password, user.passwordHash)
      : false;

    if (!user || !passwordValid) {
      await this.audit.record({
        action: 'auth.staff.login.failed',
        meta: { login: dto.login.trim().toLowerCase() },
        ...meta,
      });
      throw new UnauthorizedException('Неверный логин или пароль');
    }
    if (!user.isActive) {
      throw new ForbiddenException(
        'Учётная запись отключена. Обратитесь к администратору',
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    const tokens = await this.tokens.issuePair(
      user._id.toString(),
      user.role,
      meta,
    );
    await this.audit.record({
      actor: { id: user._id.toString(), role: user.role },
      action: 'auth.staff.login',
      ...meta,
    });

    return { ...tokens, user: toUserResponse(user) };
  }

  // ---------------------------------------------------------------------------
  // Клиенты магазина
  // ---------------------------------------------------------------------------

  async registerCustomer(dto: CustomerRegisterDto, meta: RequestMeta) {
    const email = normalizeEmail(dto.email);
    const existing = await this.users.findByEmail(email, true);

    if (existing && existing.emailVerifiedAt) {
      throw new ConflictException(
        'Почта уже зарегистрирована. Войдите или восстановите пароль',
      );
    }

    const passwordHash = await hashPassword(dto.password);
    const consentAt = new Date();
    // Версия согласия — редакция юридического документа, если он отмечен как согласие.
    const consentDocument = await this.legal.getConsentDocument();
    const policyVersion = consentDocument
      ? String(consentDocument.version)
      : this.config.audit.policyVersion;
    const consentIp = meta.ip ?? null;
    let userId: string;

    if (existing) {
      // Повторная регистрация до подтверждения почты: обновляем данные и шлём новый код.
      existing.passwordHash = passwordHash;
      existing.firstName = dto.firstName;
      existing.lastName = dto.lastName;
      existing.middleName = dto.middleName;
      existing.phone = dto.phone;
      existing.deliveryAddress = dto.deliveryAddress;
      existing.personalDataConsent = dto.personalDataConsent;
      existing.personalDataConsentAt = consentAt;
      existing.personalDataConsentIp = consentIp;
      existing.personalDataConsentPolicyVersion = policyVersion;
      existing.isActive = false;
      await existing.save();
      userId = existing._id.toString();
    } else {
      const created = await this.userModel.create({
        role: ROLES.CUSTOMER,
        email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        middleName: dto.middleName,
        phone: dto.phone,
        deliveryAddress: dto.deliveryAddress,
        isActive: false,
        emailVerifiedAt: null,
        loyaltyMember: false,
        personalDataConsent: dto.personalDataConsent,
        personalDataConsentAt: consentAt,
        personalDataConsentIp: consentIp,
        personalDataConsentPolicyVersion: policyVersion,
      });
      userId = created._id.toString();
    }

    await this.codes.issueEmailCode(email, CODE_PURPOSES.REGISTER);
    await this.audit.record({
      action: 'auth.customer.register',
      category: AUDIT_CATEGORIES.SECURITY,
      meta: { email },
      ...meta,
    });
    // Отдельная запись согласия: её храним дольше журнала безопасности.
    await this.audit.record({
      action: 'consent.personal_data.granted',
      category: AUDIT_CATEGORIES.CONSENT,
      entity: 'user',
      entityId: userId,
      actor: { id: userId, role: ROLES.CUSTOMER },
      meta: {
        granted: true,
        policyVersion,
        policySlug: consentDocument?.slug ?? null,
        source: 'registration',
      },
      ...meta,
    });

    return { message: 'Код подтверждения отправлен на почту', email };
  }

  async verifyCustomerRegistration(
    dto: VerifyEmailCodeDto,
    meta: RequestMeta,
  ): Promise<AuthResponse> {
    const email = normalizeEmail(dto.email);
    await this.codes.verifyEmailCode(email, CODE_PURPOSES.REGISTER, dto.code);

    const user = await this.users.findByEmail(email);
    if (!user) throw new BadRequestException('Пользователь не найден');
    if (user.role !== ROLES.CUSTOMER)
      throw new BadRequestException('Это не клиентский аккаунт');

    if (!user.emailVerifiedAt) {
      user.emailVerifiedAt = new Date();
      user.isActive = true;
      user.lastLoginAt = new Date();
      await user.save();
    } else {
      user.lastLoginAt = new Date();
      await user.save();
    }

    const tokens = await this.tokens.issuePair(
      user._id.toString(),
      user.role,
      meta,
    );
    await this.audit.record({
      actor: { id: user._id.toString(), role: user.role },
      action: 'auth.customer.verify',
      meta: { email },
      ...meta,
    });

    return { ...tokens, user: toUserResponse(user) };
  }

  async customerLogin(
    dto: CustomerLoginDto,
    meta: RequestMeta,
  ): Promise<AuthResponse> {
    const email = normalizeEmail(dto.email);
    const user = await this.users.findByEmail(email, true);
    const passwordValid = user
      ? await verifyPassword(dto.password, user.passwordHash)
      : false;

    if (!user || user.role !== ROLES.CUSTOMER || !passwordValid) {
      await this.audit.record({
        action: 'auth.customer.login.failed',
        meta: { email },
        ...meta,
      });
      throw new UnauthorizedException('Неверная почта или пароль');
    }

    this.assertCustomerCanLogin(user);

    user.lastLoginAt = new Date();
    await user.save();

    const tokens = await this.tokens.issuePair(
      user._id.toString(),
      user.role,
      meta,
    );
    await this.audit.record({
      actor: { id: user._id.toString(), role: user.role },
      action: 'auth.customer.login',
      meta: { method: 'password' },
      ...meta,
    });

    return { ...tokens, user: toUserResponse(user) };
  }

  /** Код на почту для входа без пароля. Не раскрываем, существует ли аккаунт. */
  async requestCustomerLoginCode(email: string, meta: RequestMeta) {
    const normalized = normalizeEmail(email);
    const user = await this.users.findByEmail(normalized);

    if (
      user &&
      user.role === ROLES.CUSTOMER &&
      user.isActive &&
      user.emailVerifiedAt
    ) {
      await this.codes.issueEmailCode(normalized, CODE_PURPOSES.LOGIN);
      await this.audit.record({
        actor: { id: user._id.toString(), role: user.role },
        action: 'auth.customer.code.request',
        ...meta,
      });
    }

    return { message: 'Если почта зарегистрирована, код отправлен на неё' };
  }

  async loginCustomerByCode(
    dto: VerifyEmailCodeDto,
    meta: RequestMeta,
  ): Promise<AuthResponse> {
    const email = normalizeEmail(dto.email);
    await this.codes.verifyEmailCode(email, CODE_PURPOSES.LOGIN, dto.code);

    const user = await this.users.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException(
        'Аккаунт с этой почтой не найден. Оформите заказ или зарегистрируйтесь.',
      );
    }
    if (user.role !== ROLES.CUSTOMER) {
      throw new UnauthorizedException(
        'Эта почта используется как аккаунт сотрудника. Для кабинета покупателя укажите другую почту.',
      );
    }

    this.assertCustomerCanLogin(user);

    user.lastLoginAt = new Date();
    await user.save();

    const tokens = await this.tokens.issuePair(
      user._id.toString(),
      user.role,
      meta,
    );
    await this.audit.record({
      actor: { id: user._id.toString(), role: user.role },
      action: 'auth.customer.login',
      meta: { method: 'email_code' },
      ...meta,
    });

    return { ...tokens, user: toUserResponse(user) };
  }

  // ---------------------------------------------------------------------------
  // Восстановление пароля
  // ---------------------------------------------------------------------------

  async forgotPassword(dto: ForgotPasswordDto, meta: RequestMeta) {
    const email = normalizeEmail(dto.email);
    const user = await this.users.findByEmail(email);

    if (user && user.isActive) {
      await this.codes.issuePasswordReset(user._id.toString(), email);
      await this.audit.record({
        actor: { id: user._id.toString(), role: user.role },
        action: 'auth.password.forgot',
        ...meta,
      });
    }

    // Одинаковый ответ, чтобы нельзя было перебором узнать наличие аккаунта.
    return {
      message: 'Если почта зарегистрирована, письмо со ссылкой отправлено',
    };
  }

  async resetPassword(dto: ResetPasswordDto, meta: RequestMeta) {
    const userId = await this.codes.consumePasswordReset(dto.token);
    const user = await this.users.findById(userId);

    user.passwordHash = await hashPassword(dto.password);
    await user.save();
    await this.tokens.revokeAllForUser(userId);

    await this.audit.record({
      actor: { id: user._id.toString(), role: user.role },
      action: 'auth.password.reset',
      ...meta,
    });

    return { message: 'Пароль изменён, войдите с новым паролем' };
  }

  // ---------------------------------------------------------------------------
  // Сессия
  // ---------------------------------------------------------------------------

  async refresh(
    refreshToken: string,
    meta: RequestMeta,
  ): Promise<AuthResponse> {
    const { tokens, userId } = await this.tokens.rotate(refreshToken, meta);
    const user = await this.users.findById(userId);
    return { ...tokens, user: toUserResponse(user) };
  }

  async logout(refreshToken: string): Promise<{ message: string }> {
    await this.tokens.revoke(refreshToken);
    return { message: 'Вы вышли из системы' };
  }

  async revokeUserSessions(
    userId: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<{ message: string }> {
    const user = await this.users.findById(userId);
    await this.tokens.revokeAllForUser(userId);
    await this.audit.record({
      actor,
      action: 'user.sessions.revoke',
      entity: 'user',
      entityId: userId,
      meta: { login: user.login ?? null },
      ...meta,
    });
    return { message: 'Все сессии пользователя завершены' };
  }

  async me(userId: string): Promise<UserResponse> {
    return toUserResponse(await this.users.findById(userId));
  }

  /** Для писем и заказов. */
  customerName(user: UserDocument): string {
    return displayName(user);
  }

  private assertCustomerCanLogin(user: UserDocument): void {
    if (!user.emailVerifiedAt) {
      throw new ForbiddenException('Подтвердите почту: введите код из письма');
    }
    if (!user.isActive) {
      throw new ForbiddenException('Учётная запись отключена');
    }
  }
}
