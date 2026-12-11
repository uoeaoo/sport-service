import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { requestMeta } from '../../common/utils/request-meta.util';
import { CheckoutService } from './checkout.service';
import { OrdersService } from './orders.service';
import { CreateGuestOrderDto } from './dto/orders.dto';

@ApiTags('checkout')
@Public()
@Controller('checkout')
export class CheckoutController {
  constructor(
    private readonly orders: OrdersService,
    private readonly checkout: CheckoutService,
  ) {}

  @Post('orders')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Гостевой заказ без предварительной регистрации' })
  create(@Body() dto: CreateGuestOrderDto, @Req() request: Request) {
    return this.orders.createGuest(dto, requestMeta(request));
  }

  @Get('company')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Проверка компании по ИНН (DaData, РФ)' })
  company(@Query('inn') inn = '') {
    return this.checkout.lookupCompany(inn);
  }
}
