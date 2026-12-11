import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES, type AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { AccountService } from './account.service';
import {
  ConfirmEmailChangeDto,
  UpdateAccountDto,
} from './dto/account.dto';

@ApiTags('account')
@ApiBearerAuth()
@Roles(ROLES.CUSTOMER)
@Controller('account')
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get('me')
  @ApiOperation({ summary: 'Профиль текущего клиента' })
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.account.me(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Изменить профиль клиента' })
  update(
    @Body() dto: UpdateAccountDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.account.update(user.id, dto, user, requestMeta(request));
  }

  @Post('email/request')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Код подтверждения на текущую почту' })
  requestEmail(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.account.requestEmailChange(user.id, user, requestMeta(request));
  }

  @Post('email/confirm')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Подтвердить смену почты кодом' })
  confirmEmail(
    @Body() dto: ConfirmEmailChangeDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.account.confirmEmailChange(
      user.id,
      dto,
      user,
      requestMeta(request),
    );
  }

  @Delete()
  @ApiOperation({ summary: 'Удалить аккаунт (данные обезличиваются)' })
  remove(@CurrentUser() user: AuthenticatedUser, @Req() request: Request) {
    return this.account.deleteAccount(user.id, user, requestMeta(request));
  }
}
