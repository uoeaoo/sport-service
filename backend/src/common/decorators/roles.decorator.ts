import { SetMetadata } from '@nestjs/common';
import type { Role } from '../types/auth.types';

export const ROLES_KEY = 'roles';

/** Ограничивает роут конкретными ролями (например, только CUSTOMER). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
