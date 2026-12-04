import { SetMetadata } from '@nestjs/common';
import type { PermissionCode } from '../constants/permissions';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Требует наличие указанных прав у сотрудника.
 * Администратор проходит проверку всегда.
 */
export const RequirePermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
