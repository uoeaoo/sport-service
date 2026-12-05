import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'crypto';

export const sha256 = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

/** HMAC с секретом приложения — коды в БД нельзя подобрать без .env. */
export const hmac = (value: string, secret: string): string =>
  createHmac('sha256', secret).update(value).digest('hex');

export const randomToken = (): string => randomBytes(32).toString('hex');

/** Шестизначный код, ведущие нули сохраняются. */
export const numericCode = (length = 6): string =>
  String(randomInt(0, 10 ** length)).padStart(length, '0');

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
