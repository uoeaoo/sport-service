export interface AppConfiguration {
  nodeEnv: string;
  port: number;
  apiPrefix: string;
  corsOrigins: string[];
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
  uploadsDir: string;
  uploadsPublicPrefix: string;
  passwordResetTtlMinutes: number;
  emailCodeTtlMinutes: number;
}

const int = (value: string | undefined, fallback: number): number => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const bool = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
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
    uploadsDir: process.env.UPLOADS_DIR ?? 'uploads',
    uploadsPublicPrefix: process.env.UPLOADS_PUBLIC_PREFIX ?? '/uploads',
    passwordResetTtlMinutes: int(process.env.PASSWORD_RESET_TTL_MINUTES, 60),
    emailCodeTtlMinutes: int(process.env.EMAIL_CODE_TTL_MINUTES, 15),
  };
};
