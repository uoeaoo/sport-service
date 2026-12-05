import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PERMISSIONS } from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES, type AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { UsersService } from './users.service';
import { toUserResponse } from './users.mapper';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryUsersDto } from './dto/query-users.dto';

@ApiTags('customers')
@ApiBearerAuth()
@Controller('customers')
export class CustomersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CUSTOMERS_READ)
  @ApiOperation({ summary: 'Список клиентов магазина' })
  list(@Query() query: QueryUsersDto) {
    return this.usersService.listCustomers(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_READ)
  async getOne(@Param('id') id: string) {
    const user = await this.usersService.findById(id);
    // Через /customers отдаём только клиентов, не персонал.
    if (user.role !== ROLES.CUSTOMER)
      throw new NotFoundException('Клиент не найден');
    return toUserResponse(user);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_WRITE)
  @ApiOperation({ summary: 'Редактирование клиента, выдача карты лояльности' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCustomerDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.usersService.updateCustomer(
      id,
      dto,
      actor,
      requestMeta(request),
    );
  }
}
