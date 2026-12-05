import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfigService } from '../../../config/app-config.service';
import type {
  AuthenticatedUser,
  JwtPayload,
} from '../../../common/types/auth.types';
import type { PermissionCode } from '../../../common/constants/permissions';
import { UsersService } from '../../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: AppConfigService,
    private readonly users: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.jwtAccessSecret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (payload.isRefresh) {
      throw new UnauthorizedException('Неверный тип токена');
    }
    try {
      const user = await this.users.findById(payload.sub);
      if (!user.isActive)
        throw new UnauthorizedException('Учётная запись отключена');
      return {
        id: user._id.toString(),
        role: user.role,
        login: user.login ?? null,
        email: user.email ?? null,
        permissions: (user.permissions ?? []) as PermissionCode[],
      };
    } catch (error) {
      throw new UnauthorizedException(
        error instanceof Error && error.message
          ? error.message
          : 'Не удалось авторизоваться',
      );
    }
  }
}
