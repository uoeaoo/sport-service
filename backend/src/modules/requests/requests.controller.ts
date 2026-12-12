import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { PERMISSIONS } from '../../common/constants/permissions';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { RequestsService } from './requests.service';
import {
  CreateContactRequestDto,
  QueryContactRequestsDto,
  UpdateContactRequestDto,
} from './dto/contact-request.dto';

@ApiTags('requests')
@Public()
@Controller('requests')
export class PublicRequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Оставить заявку на звонок/консультацию' })
  create(@Body() dto: CreateContactRequestDto, @Req() request: Request) {
    return this.requests.create(dto, requestMeta(request));
  }
}

@ApiTags('requests')
@ApiBearerAuth()
@Controller('admin/requests')
export class AdminRequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.REQUESTS_READ)
  list(@Query() query: QueryContactRequestsDto) {
    return this.requests.list(query.status);
  }

  @Get('unread-count')
  @RequirePermissions(PERMISSIONS.REQUESTS_READ)
  unread() {
    return this.requests.unreadCount();
  }

  @Patch('read-all')
  @RequirePermissions(PERMISSIONS.REQUESTS_WRITE)
  readAll(@CurrentUser() actor: AuthenticatedUser) {
    return this.requests.markAllRead(actor);
  }

  @Patch(':id/read')
  @RequirePermissions(PERMISSIONS.REQUESTS_WRITE)
  read(@Param('id') id: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.requests.markRead(id, actor);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.REQUESTS_WRITE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateContactRequestDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.requests.update(id, dto, actor, requestMeta(request));
  }
}
