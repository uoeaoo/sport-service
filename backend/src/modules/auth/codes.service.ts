import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppConfigService } from '../../config/app-config.service';
import { MailService } from '../../infra/mail/mail.service';
import {
  hmac,
  numericCode,
  randomToken,
  safeEqual,
  sha256,
} from '../../common/utils/crypto.util';
import {
  CODE_PURPOSES,
  VerificationCode,
  type CodePurpose,
  type VerificationCodeDocument,
} from './schemas/verification-code.schema';
import {
  PasswordResetToken,
  type PasswordResetTokenDocument,
} from './schemas/password-reset-token.schema';

const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60_000;

@Injectable()
export class CodesService {
  constructor(
    private readonly config: AppConfigService,
    private readonly mail: MailService,
    @InjectModel(VerificationCode.name)
    private readonly codeModel: Model<VerificationCodeDocument>,
    @InjectModel(PasswordResetToken.name)
    private readonly resetModel: Model<PasswordResetTokenDocument>,
  ) {}

  private hashCode(email: string, purpose: CodePurpose, code: string): string {
    return hmac(`${purpose}:${email}:${code}`, this.config.jwtAccessSecret);
  }

  /** Создаёт и отправляет шестизначный код. Повторная отправка — не чаще раза в минуту. */
  async issueEmailCode(email: string, purpose: CodePurpose): Promise<void> {
    const normalized = email.trim().toLowerCase();
    const last = await this.codeModel
      .findOne({ email: normalized, purpose, consumedAt: null })
      .sort({ createdAt: -1 })
      .exec();

    if (
      last?.createdAt &&
      Date.now() - last.createdAt.getTime() < RESEND_COOLDOWN_MS
    ) {
      throw new HttpException(
        'Код уже отправлен. Повторите попытку через минуту',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = numericCode(6);
    await this.codeModel.create({
      email: normalized,
      purpose,
      codeHash: this.hashCode(normalized, purpose, code),
      expiresAt: new Date(
        Date.now() + this.config.emailCodeTtlMinutes * 60_000,
      ),
    });

    if (purpose === CODE_PURPOSES.REGISTER) {
      await this.mail.sendVerificationCode(normalized, code);
    } else {
      await this.mail.sendLoginCode(normalized, code);
    }
  }

  async verifyEmailCode(
    email: string,
    purpose: CodePurpose,
    code: string,
  ): Promise<void> {
    const normalized = email.trim().toLowerCase();
    // Локальная разработка без SMTP: фиксированный код из AUTH_TEST_CODE.
    if (
      !this.config.isProduction &&
      this.config.authTestCode &&
      code.trim() === this.config.authTestCode
    ) {
      return;
    }
    const record = await this.codeModel
      .findOne({ email: normalized, purpose, consumedAt: null })
      .sort({ createdAt: -1 })
      .exec();

    if (!record)
      throw new BadRequestException('Код не найден. Запросите новый');
    if (record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException(
        'Срок действия кода истёк. Запросите новый',
      );
    }
    if (record.attempts >= MAX_ATTEMPTS) {
      throw new HttpException(
        'Слишком много попыток. Запросите новый код',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const expected = this.hashCode(normalized, purpose, code.trim());
    if (!safeEqual(expected, record.codeHash)) {
      record.attempts += 1;
      await record.save();
      throw new BadRequestException('Неверный код');
    }

    record.consumedAt = new Date();
    await record.save();
  }

  /** Создаёт ссылку восстановления пароля и отправляет её письмом. */
  async issuePasswordReset(userId: string, email: string): Promise<void> {
    const token = randomToken();
    await this.resetModel.create({
      userId: new Types.ObjectId(userId),
      tokenHash: sha256(token),
      expiresAt: new Date(
        Date.now() + this.config.passwordResetTtlMinutes * 60_000,
      ),
    });

    const url = `${this.config.frontendUrl.replace(/\/$/, '')}/reset-password?token=${token}`;
    await this.mail.sendPasswordReset(email, url);
  }

  async consumePasswordReset(token: string): Promise<string> {
    const record = await this.resetModel
      .findOne({ tokenHash: sha256(token) })
      .exec();
    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Ссылка недействительна или истекла');
    }
    record.usedAt = new Date();
    await record.save();
    return record.userId.toString();
  }
}
