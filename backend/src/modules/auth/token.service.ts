import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model, Types } from 'mongoose';
import { randomUUID } from 'crypto';
import type { SignOptions } from 'jsonwebtoken';
import { AppConfigService } from '../../config/app-config.service';
import { sha256 } from '../../common/utils/crypto.util';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import type { JwtPayload, Role } from '../../common/types/auth.types';
import { UsersService } from '../users/users.service';
import {
  RefreshToken,
  type RefreshTokenDocument,
} from './schemas/refresh-token.schema';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: AppConfigService,
    @InjectModel(RefreshToken.name)
    private readonly refreshModel: Model<RefreshTokenDocument>,
    private readonly users: UsersService,
  ) {}

  async issuePair(
    userId: string,
    role: Role,
    meta: RequestMeta = {},
  ): Promise<AuthTokens> {
    const accessToken = await this.jwt.signAsync(
      { sub: userId, role, jti: randomUUID() } satisfies JwtPayload,
      {
        secret: this.config.jwtAccessSecret,
        expiresIn: this.config.jwtAccessTtl as SignOptions['expiresIn'],
      },
    );

    const refreshToken = await this.jwt.signAsync(
      {
        sub: userId,
        role,
        isRefresh: true,
        jti: randomUUID(),
      } satisfies JwtPayload,
      {
        secret: this.config.jwtRefreshSecret,
        expiresIn: this.config.jwtRefreshTtl as SignOptions['expiresIn'],
      },
    );

    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
    const decoded = this.jwt.decode(refreshToken) as { exp?: number } | null;
    const expiresAt = new Date(
      (decoded?.exp ?? Math.floor(Date.now() / 1000) + 30 * 86400) * 1000,
    );

    await this.refreshModel.create({
      userId: new Types.ObjectId(userId),
      tokenHash: sha256(refreshToken),
      expiresAt,
      ip: meta.ip ?? null,
      userAgent: meta.userAgent ?? null,
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.config.jwtAccessTtl,
    };
  }

  /** Ротация refresh-токена: старый отзывается, выдаётся новая пара. */
  async rotate(
    refreshToken: string,
    meta: RequestMeta = {},
  ): Promise<{ tokens: AuthTokens; userId: string }> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: this.config.jwtRefreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Сессия истекла, войдите заново');
    }

    if (!payload.isRefresh || !payload.sub) {
      throw new UnauthorizedException('Неверный тип токена');
    }

    const stored = await this.refreshModel
      .findOne({ tokenHash: sha256(refreshToken) })
      .exec();
    if (
      !stored ||
      stored.revokedAt ||
      stored.expiresAt.getTime() < Date.now()
    ) {
      if (!stored) {
        // Похоже на повторное использование украденного токена — гасим все сессии.
        await this.revokeAllForUser(payload.sub);
      }
      throw new UnauthorizedException('Сессия истекла, войдите заново');
    }

    stored.revokedAt = new Date();
    await stored.save();

    const user = await this.users.findById(payload.sub);
    if (!user.isActive)
      throw new UnauthorizedException('Учётная запись отключена');

    const tokens = await this.issuePair(payload.sub, user.role, meta);
    return { tokens, userId: payload.sub };
  }

  async revoke(refreshToken: string): Promise<void> {
    await this.refreshModel
      .updateOne(
        { tokenHash: sha256(refreshToken), revokedAt: null },
        { revokedAt: new Date() },
      )
      .exec();
  }

  async revokeAllForUser(userId: string): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) return;
    await this.refreshModel
      .updateMany(
        { userId: new Types.ObjectId(userId), revokedAt: null },
        { revokedAt: new Date() },
      )
      .exec();
  }
}
