import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { Roles } from '../../common/decorators/roles.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PERMISSIONS } from '../../common/constants/permissions';
import { ROLES } from '../../common/types/auth.types';
import { AuthService } from './auth.service';
import {
  CustomerLoginDto,
  CustomerRegisterDto,
  RequestEmailCodeDto,
  ForgotPasswordDto,
  RefreshTokenDto,
  ResetPasswordDto,
  StaffLoginDto,
  VerifyEmailCodeDto,
} from './dto/auth.dto';

@ApiTags('auth')
@Controller('auth')
// Общий лимит на все auth-роуты; для входа и кодов он строже (см. ниже).
@Throttle({ default: { limit: 20, ttl: 60_000 } })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('staff/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Вход администратора/сотрудника по логину и паролю',
  })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  staffLogin(@Body() dto: StaffLoginDto, @Req() request: Request) {
    return this.authService.staffLogin(dto, requestMeta(request));
  }

  @Public()
  @Post('customer/register')
  @ApiOperation({
    summary: 'Регистрация клиента: создаёт аккаунт и отправляет код на почту',
  })
  register(@Body() dto: CustomerRegisterDto, @Req() request: Request) {
    return this.authService.registerCustomer(dto, requestMeta(request));
  }

  @Public()
  @Post('customer/register/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Подтверждение почты кодом, выдаёт токены' })
  verify(@Body() dto: VerifyEmailCodeDto, @Req() request: Request) {
    return this.authService.verifyCustomerRegistration(
      dto,
      requestMeta(request),
    );
  }

  @Public()
  @Post('customer/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Вход клиента по почте и паролю' })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  customerLogin(@Body() dto: CustomerLoginDto, @Req() request: Request) {
    return this.authService.customerLogin(dto, requestMeta(request));
  }

  @Public()
  @Post('customer/code/request')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Отправить код для входа без пароля' })
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  requestLoginCode(@Body() dto: RequestEmailCodeDto, @Req() request: Request) {
    return this.authService.requestCustomerLoginCode(
      dto.email,
      requestMeta(request),
    );
  }

  @Public()
  @Post('customer/code/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Вход клиента по коду из письма' })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  loginByCode(@Body() dto: VerifyEmailCodeDto, @Req() request: Request) {
    return this.authService.loginCustomerByCode(dto, requestMeta(request));
  }

  @Public()
  @Post('password/forgot')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Запрос ссылки на восстановление пароля' })
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto, @Req() request: Request) {
    return this.authService.forgotPassword(dto, requestMeta(request));
  }

  @Public()
  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Сброс пароля по токену из письма' })
  resetPassword(@Body() dto: ResetPasswordDto, @Req() request: Request) {
    return this.authService.resetPassword(dto, requestMeta(request));
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Обновление access-токена (ротация refresh)' })
  refresh(@Body() dto: RefreshTokenDto, @Req() request: Request) {
    return this.authService.refresh(dto.refreshToken, requestMeta(request));
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Отзыв refresh-токена' })
  logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
  }

  @Post('sessions/:userId/revoke')
  @Roles(ROLES.ADMIN)
  @RequirePermissions(PERMISSIONS.USERS_WRITE)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Завершить все сессии пользователя (только администратор)',
  })
  revokeSessions(
    @Param('userId') userId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.authService.revokeUserSessions(
      userId,
      actor,
      requestMeta(request),
    );
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Текущий пользователь по access-токену' })
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.me(user.id);
  }
}
