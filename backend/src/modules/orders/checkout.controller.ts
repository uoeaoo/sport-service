import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { requestMeta } from '../../common/utils/request-meta.util';
import { CheckoutService } from './checkout.service';
import { OrdersService } from './orders.service';
import {
  ClaimOrderDto,
  CreateGuestOrderDto,
  RequestOrderClaimDto,
} from './dto/orders.dto';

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

  @Post('orders/:number/claim/request')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Запросить код привязки гостевого заказа' })
  requestClaim(@Param('number') number: string, @Req() request: Request) {
    return this.orders.requestClaim(number, requestMeta(request));
  }

  @Post('orders/claim')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Подтвердить заказ и войти в аккаунт' })
  claim(@Body() dto: ClaimOrderDto, @Req() request: Request) {
    return this.orders.claimOrder(dto.number, dto.code, requestMeta(request));
  }

  @Get('company')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Проверка компании по ИНН (DaData, РФ)' })
  company(@Query('inn') inn = '') {
    return this.checkout.lookupCompany(inn);
  }
}
