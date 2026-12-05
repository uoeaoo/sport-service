import type { PermissionCode } from '../constants/permissions';

export const ROLES = {
  ADMIN: 'ADMIN',
  STAFF: 'STAFF',
  CUSTOMER: 'CUSTOMER',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

/** То, что кладём в req.user после проверки JWT. */
export interface AuthenticatedUser {
  id: string;
  role: Role;
  login?: string | null;
  email?: string | null;
  permissions: PermissionCode[];
}

export interface JwtPayload {
  sub: string;
  role: Role;
  /** true — refresh-токен, чтобы его нельзя было использовать как access. */
  isRefresh?: boolean;
  /** Уникальный id токена: два логина в одну секунду не дают одинаковый JWT. */
  jti?: string;
}
