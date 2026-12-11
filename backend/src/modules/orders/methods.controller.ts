import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PERMISSIONS } from '../../common/constants/permissions';
import { Public } from '../../common/decorators/public.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { MethodsService } from './methods.service';
import {
  CreateDeliveryMethodDto,
  CreatePaymentMethodDto,
  UpdateDeliveryMethodDto,
  UpdatePaymentMethodDto,
} from './dto/orders.dto';

@ApiTags('delivery-methods')
@Controller('delivery-methods')
export class DeliveryMethodsController {
  constructor(private readonly methodsService: MethodsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Активные методы доставки (витрина)' })
  async list() {
    const items = await this.methodsService.listDelivery(true);
    return items.map((item) => ({
      id: item._id.toString(),
      name: item.name,
      isPickup: item.isPickup,
      price: item.priceMinor / 100,
    }));
  }

  @Get('all')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.METHODS_READ)
  @ApiOperation({ summary: 'Все методы доставки (админка)' })
  async listAll() {
    const items = await this.methodsService.listDelivery(false);
    return items.map((item) => ({
      id: item._id.toString(),
      name: item.name,
      isPickup: item.isPickup,
      isActive: item.isActive,
      price: item.priceMinor / 100,
      sortOrder: item.sortOrder,
    }));
  }

  @Post()
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.METHODS_WRITE)
  create(
    @Body() dto: CreateDeliveryMethodDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.methodsService.createDelivery(dto, actor, requestMeta(request));
  }

  @Patch(':id')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.METHODS_WRITE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDeliveryMethodDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.methodsService.updateDelivery(
      id,
      dto,
      actor,
      requestMeta(request),
    );
  }

  @Delete(':id')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.METHODS_WRITE)
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.methodsService.deleteDelivery(id, actor, requestMeta(request));
  }
}

@ApiTags('payment-methods')
@Controller('payment-methods')
export class PaymentMethodsController {
  constructor(private readonly methodsService: MethodsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Активные методы оплаты (витрина)' })
  async list() {
    const items = await this.methodsService.listPayment(true);
    return items.map((item) => ({
      id: item._id.toString(),
      name: item.name,
      requiresRequisites: item.requiresRequisites ?? false,
    }));
  }

  @Get('all')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.METHODS_READ)
  @ApiOperation({ summary: 'Все методы оплаты (админка)' })
  async listAll() {
    const items = await this.methodsService.listPayment(false);
    return items.map((item) => ({
      id: item._id.toString(),
      name: item.name,
      isActive: item.isActive,
      sortOrder: item.sortOrder,
    }));
  }

  @Post()
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.METHODS_WRITE)
  create(
    @Body() dto: CreatePaymentMethodDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.methodsService.createPayment(dto, actor, requestMeta(request));
  }

  @Patch(':id')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.METHODS_WRITE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentMethodDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.methodsService.updatePayment(
      id,
      dto,
      actor,
      requestMeta(request),
    );
  }

  @Delete(':id')
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.METHODS_WRITE)
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.methodsService.deletePayment(id, actor, requestMeta(request));
  }
}
