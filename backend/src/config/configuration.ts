export interface AppConfiguration {
  nodeEnv: string;
  port: number;
  apiPrefix: string;
  corsOrigins: string[];
  trustProxy: boolean | number | string;
  swaggerEnabled: boolean;
  frontendUrl: string;
  mongoUri: string;
  jwt: {
    accessSecret: string;
    accessTtl: string;
    refreshSecret: string;
    refreshTtl: string;
  };
  admin: {
    login: string;
    password: string;
    email: string;
  };
  mail: {
    host?: string;
    port: number;
    user?: string;
    password?: string;
    secure: boolean;
    from: string;
    ownerEmail: string;
  };
  audit: {
    /** Срок хранения журналов безопасности ИСПДн, дней. */
    retentionDays: number;
    /** Срок хранения согласий на обработку ПДн, дней (по умолчанию 3 года). */
    consentRetentionDays: number;
    /** Версия политики обработки ПДн, фиксируется в момент согласия. */
    policyVersion: string;
    /** Часовой пояс, в котором полночь считается моментом запуска очистки. */
    cleanupTimezone: string;
    /** Можно временно выключить планировщик (например, на время миграций). */
    cleanupEnabled: boolean;
  };
  uploadsDir: string;
  uploadsPublicPrefix: string;
  passwordResetTtlMinutes: number;
  emailCodeTtlMinutes: number;
  /** Только для локальной разработки: фиксированный код вместо письма. */
  authTestCode?: string;
}

const int = (value: string | undefined, fallback: number): number => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const bool = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
};

/**
 * trust proxy: false | число хопов | строка (loopback, IP или подсеть).
 * Нужен, чтобы за nginx/балансировщиком в журналы попадал IP клиента,
 * а не адрес прокси.
 */
export const parseTrustProxy = (
  value: string | undefined,
): boolean | number | string => {
  if (!value) return false;
  const normalized = value.trim();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;
  const hops = Number(normalized);
  return Number.isInteger(hops) ? hops : normalized;
};

const list = (value: string | undefined): string[] =>
  (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

export default (): AppConfiguration => {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const isProd = nodeEnv === 'production';

  return {
    nodeEnv,
    port: int(process.env.PORT, 3000),
    apiPrefix: process.env.API_PREFIX ?? 'api/v1',
    // В dev по умолчанию разрешаем оба фронтенда (админка и витрина).
    corsOrigins: list(
      process.env.CORS_ORIGINS ??
        'http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174',
    ),
    trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
    swaggerEnabled: bool(process.env.SWAGGER_ENABLED, nodeEnv !== 'production'),
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5174',
    mongoUri: process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/shop',
    jwt: {
      accessSecret:
        process.env.JWT_ACCESS_SECRET ??
        (isProd ? '' : 'dev-access-secret-change-me-in-production'),
      accessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
      refreshSecret:
        process.env.JWT_REFRESH_SECRET ??
        (isProd ? '' : 'dev-refresh-secret-change-me-in-production'),
      refreshTtl: process.env.JWT_REFRESH_TTL ?? '30d',
    },
    admin: {
      login: process.env.ADMIN_LOGIN ?? 'admin',
      password: process.env.ADMIN_PASSWORD ?? 'admin12345',
      email: process.env.ADMIN_EMAIL ?? 'admin@shop.local',
    },
    mail: {
      host: process.env.SMTP_HOST,
      port: int(process.env.SMTP_PORT, 1025),
      user: process.env.SMTP_USER,
      password: process.env.SMTP_PASSWORD,
      secure: bool(process.env.SMTP_SECURE, false),
      from: process.env.MAIL_FROM ?? 'Shop <no-reply@shop.local>',
      ownerEmail: process.env.OWNER_EMAIL ?? 'owner@shop.local',
    },
    audit: {
      retentionDays: int(process.env.AUDIT_RETENTION_DAYS, 365),
      consentRetentionDays: int(process.env.CONSENT_RETENTION_DAYS, 1095),
      policyVersion: process.env.PRIVACY_POLICY_VERSION ?? '1.0',
      cleanupTimezone: process.env.AUDIT_CLEANUP_TIMEZONE ?? 'Europe/Stockholm',
      cleanupEnabled: bool(process.env.AUDIT_CLEANUP_ENABLED, true),
    },
    uploadsDir: process.env.UPLOADS_DIR ?? 'uploads',
    uploadsPublicPrefix: process.env.UPLOADS_PUBLIC_PREFIX ?? '/uploads',
    passwordResetTtlMinutes: int(process.env.PASSWORD_RESET_TTL_MINUTES, 60),
    emailCodeTtlMinutes: int(process.env.EMAIL_CODE_TTL_MINUTES, 15),
    authTestCode: process.env.AUTH_TEST_CODE?.trim() || undefined,
  };
};
