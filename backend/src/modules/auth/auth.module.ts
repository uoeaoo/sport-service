import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { LegalModule } from '../legal/legal.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CodesService } from './codes.service';
import { TokenService } from './token.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import {
  VerificationCode,
  VerificationCodeSchema,
} from './schemas/verification-code.schema';
import {
  PasswordResetToken,
  PasswordResetTokenSchema,
} from './schemas/password-reset-token.schema';
import {
  RefreshToken,
  RefreshTokenSchema,
} from './schemas/refresh-token.schema';

@Module({
  imports: [
    UsersModule,
    LegalModule,
    PassportModule,
    JwtModule.register({}),
    MongooseModule.forFeature([
      { name: VerificationCode.name, schema: VerificationCodeSchema },
      { name: PasswordResetToken.name, schema: PasswordResetTokenSchema },
      { name: RefreshToken.name, schema: RefreshTokenSchema },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, CodesService, TokenService, JwtStrategy],
  exports: [AuthService, TokenService, CodesService],
})
export class AuthModule {}
