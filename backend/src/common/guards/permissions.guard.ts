import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { ROLES } from '../types/auth.types';
import type { AuthenticatedUser } from '../types/auth.types';
import type { PermissionCode } from '../constants/permissions';

/**
 * Проверяет права сотрудника. ADMIN проходит всегда.
 * Логика «все указанные права» — так проще рассуждать о доступе.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<PermissionCode[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) return true;

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user) throw new ForbiddenException('Недостаточно прав');

    if (user.role === ROLES.ADMIN) return true;
    if (user.role !== ROLES.STAFF)
      throw new ForbiddenException('Недостаточно прав');

    const granted = new Set(user.permissions ?? []);
    const missing = required.filter((code) => !granted.has(code));
    if (missing.length > 0) {
      throw new ForbiddenException(`Недостаточно прав: ${missing.join(', ')}`);
    }
    return true;
  }
}
