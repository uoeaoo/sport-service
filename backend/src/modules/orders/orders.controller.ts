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
import type { Request } from 'express';
import { PERMISSIONS } from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES, type AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { OrdersService } from './orders.service';
import {
  CreateOrderDto,
  QueryOrdersDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
} from './dto/orders.dto';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles(ROLES.CUSTOMER)
  @ApiOperation({ summary: 'Оформление заказа клиентом' })
  create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.ordersService.create(dto, user, requestMeta(request));
  }

  @Get('my')
  @Roles(ROLES.CUSTOMER)
  @ApiOperation({ summary: 'Мои заказы' })
  my(@Query() query: QueryOrdersDto, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.listMine(user.id, query);
  }

  @Get('my/:id')
  @Roles(ROLES.CUSTOMER)
  @ApiOperation({ summary: 'Мой заказ по id' })
  myOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.getForCustomer(id, user.id);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.ORDERS_READ)
  @ApiOperation({ summary: 'Все заказы (админка)' })
  list(@Query() query: QueryOrdersDto) {
    return this.ordersService.listAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.ORDERS_READ)
  getOne(@Param('id') id: string) {
    return this.ordersService.getById(id);
  }

  @Patch(':id/status')
  @RequirePermissions(PERMISSIONS.ORDERS_WRITE)
  @ApiOperation({
    summary: 'Изменить статус заказа с проверкой допустимых переходов',
  })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.ordersService.updateStatus(
      id,
      dto,
      actor,
      requestMeta(request),
    );
  }

  @Patch(':id/payment-status')
  @RequirePermissions(PERMISSIONS.ORDERS_WRITE)
  @ApiOperation({ summary: 'Изменить статус оплаты' })
  updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.ordersService.updatePaymentStatus(
      id,
      dto.paymentStatus,
      actor,
      requestMeta(request),
    );
  }
}
