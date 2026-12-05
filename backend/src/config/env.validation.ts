/**
 * Валидация окружения на старте приложения.
 * Бросаем ошибку сразу, чтобы не запуститься с небезопасной конфигурацией.
 */
const asString = (value: unknown): string =>
  typeof value === 'string' ? value : '';

export function validateEnv(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const nodeEnv = asString(raw.NODE_ENV) || 'development';
  const isProd = nodeEnv === 'production';
  const problems: string[] = [];

  if (isProd) {
    if (!asString(raw.JWT_ACCESS_SECRET)) {
      problems.push('JWT_ACCESS_SECRET обязателен в production');
    }
    if (!asString(raw.JWT_REFRESH_SECRET)) {
      problems.push('JWT_REFRESH_SECRET обязателен в production');
    }
    if (!asString(raw.MONGO_URI))
      problems.push('MONGO_URI обязателен в production');

    const adminPassword = asString(raw.ADMIN_PASSWORD);
    if (!adminPassword || adminPassword === 'admin12345') {
      problems.push(
        'ADMIN_PASSWORD должен быть задан и не совпадать со значением по умолчанию',
      );
    }
  }

  const corsOrigins = asString(raw.CORS_ORIGINS)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (isProd && corsOrigins.length === 0) {
    problems.push(
      'CORS_ORIGINS обязателен в production (список доменов через запятую)',
    );
  }

  const mongoUri = asString(raw.MONGO_URI);
  if (mongoUri && !/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
    problems.push(
      'MONGO_URI должен начинаться с mongodb:// или mongodb+srv://',
    );
  }

  const port = Number(raw.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    problems.push('PORT должен быть целым числом от 1 до 65535');
  }

  if (problems.length > 0) {
    throw new Error(
      `Некорректная конфигурация окружения:\n- ${problems.join('\n- ')}`,
    );
  }

  return raw;
}
