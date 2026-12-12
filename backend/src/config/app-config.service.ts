import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfiguration } from './configuration';

/**
 * Типизированная обёртка над ConfigService: в коде нет «магических» строк
 * и необязательных значений там, где они обязательны.
 */
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService) {}

  get nodeEnv(): string {
    return this.config.get<string>('nodeEnv') ?? 'development';
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  get port(): number {
    return this.config.get<number>('port') ?? 3000;
  }

  get apiPrefix(): string {
    return this.config.get<string>('apiPrefix') ?? 'api/v1';
  }

  get corsOrigins(): string[] {
    return this.config.get<string[]>('corsOrigins') ?? [];
  }

  get trustProxy(): boolean | number | string {
    return this.config.get<boolean | number | string>('trustProxy') ?? false;
  }

  get swaggerEnabled(): boolean {
    return this.config.get<boolean>('swaggerEnabled') ?? false;
  }

  get frontendUrl(): string {
    return this.config.get<string>('frontendUrl') ?? 'http://localhost:5174';
  }

  get mongoUri(): string {
    return (
      this.config.get<string>('mongoUri') ?? 'mongodb://127.0.0.1:27017/shop'
    );
  }

  get authTestCode(): string | undefined {
    return this.config.get<string>('authTestCode');
  }

  get jwtAccessSecret(): string {
    return this.config.get<string>('jwt.accessSecret') ?? '';
  }

  get jwtAccessTtl(): string {
    return this.config.get<string>('jwt.accessTtl') ?? '15m';
  }

  get jwtRefreshSecret(): string {
    return this.config.get<string>('jwt.refreshSecret') ?? '';
  }

  get jwtRefreshTtl(): string {
    return this.config.get<string>('jwt.refreshTtl') ?? '30d';
  }

  get admin(): AppConfiguration['admin'] {
    return {
      login: this.config.get<string>('admin.login') ?? 'admin',
      password: this.config.get<string>('admin.password') ?? '',
      email: this.config.get<string>('admin.email') ?? 'admin@shop.local',
    };
  }

  get mail(): AppConfiguration['mail'] {
    return {
      host: this.config.get<string>('mail.host'),
      port: this.config.get<number>('mail.port') ?? 1025,
      user: this.config.get<string>('mail.user'),
      password: this.config.get<string>('mail.password'),
      secure: this.config.get<boolean>('mail.secure') ?? false,
      from:
        this.config.get<string>('mail.from') ?? 'Shop <no-reply@shop.local>',
      ownerEmail:
        this.config.get<string>('mail.ownerEmail') ?? 'owner@shop.local',
    };
  }

  get audit(): AppConfiguration['audit'] {
    return {
      retentionDays: this.config.get<number>('audit.retentionDays') ?? 365,
      consentRetentionDays:
        this.config.get<number>('audit.consentRetentionDays') ?? 1095,
      policyVersion: this.config.get<string>('audit.policyVersion') ?? '1.0',
      cleanupTimezone:
        this.config.get<string>('audit.cleanupTimezone') ?? 'Europe/Stockholm',
      cleanupEnabled: this.config.get<boolean>('audit.cleanupEnabled') ?? true,
    };
  }

  get uploadsDir(): string {
    return this.config.get<string>('uploadsDir') ?? 'uploads';
  }

  get uploadsPublicPrefix(): string {
    return this.config.get<string>('uploadsPublicPrefix') ?? '/uploads';
  }

  get passwordResetTtlMinutes(): number {
    return this.config.get<number>('passwordResetTtlMinutes') ?? 60;
  }

  get emailCodeTtlMinutes(): number {
    return this.config.get<number>('emailCodeTtlMinutes') ?? 15;
  }
}
