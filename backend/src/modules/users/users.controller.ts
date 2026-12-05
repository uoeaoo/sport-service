import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  PERMISSIONS,
  PERMISSION_GROUPS,
} from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES, type AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { UsersService } from './users.service';
import { toUserResponse } from './users.mapper';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { QueryUsersDto } from './dto/query-users.dto';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('permissions')
  @RequirePermissions(PERMISSIONS.USERS_READ)
  @ApiOperation({ summary: 'Справочник прав доступа для чекбоксов в админке' })
  permissionsCatalog() {
    return PERMISSION_GROUPS;
  }

  @Get()
  @RequirePermissions(PERMISSIONS.USERS_READ)
  @ApiOperation({ summary: 'Список сотрудников и администраторов' })
  list(@Query() query: QueryUsersDto) {
    return this.usersService.list({ ...query, role: query.role ?? undefined });
  }

  @Post()
  @Roles(ROLES.ADMIN)
  @RequirePermissions(PERMISSIONS.USERS_WRITE)
  @ApiOperation({ summary: 'Создать сотрудника (только администратор)' })
  create(
    @Body() dto: CreateStaffDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.usersService.createStaff(dto, actor, requestMeta(request));
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.USERS_READ)
  async getOne(@Param('id') id: string) {
    return toUserResponse(await this.usersService.findById(id));
  }

  @Patch(':id')
  @Roles(ROLES.ADMIN)
  @RequirePermissions(PERMISSIONS.USERS_WRITE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateStaffDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.usersService.updateStaff(id, dto, actor, requestMeta(request));
  }

  @Delete(':id')
  @Roles(ROLES.ADMIN)
  @RequirePermissions(PERMISSIONS.USERS_WRITE)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivate(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    await this.usersService.deactivateStaff(id, actor, requestMeta(request));
  }
}
