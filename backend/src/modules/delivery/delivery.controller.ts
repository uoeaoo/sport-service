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
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { DeliveryService } from './delivery.service';
import {
  CreateDeliveryRegionDto,
  UpdateDeliveryRegionDto,
} from './dto/delivery-region.dto';

@ApiTags('delivery')
@ApiBearerAuth()
@Controller('delivery-regions')
export class DeliveryAdminController {
  constructor(private readonly delivery: DeliveryService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.METHODS_READ)
  list() {
    return this.delivery.listAll();
  }

  @Post()
  @RequirePermissions(PERMISSIONS.METHODS_WRITE)
  create(
    @Body() dto: CreateDeliveryRegionDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.delivery.create(dto, actor, requestMeta(request));
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.METHODS_WRITE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDeliveryRegionDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.delivery.update(id, dto, actor, requestMeta(request));
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.METHODS_WRITE)
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.delivery.remove(id, actor, requestMeta(request));
  }
}

@ApiTags('site')
@Public()
@Controller('site')
export class DeliveryPublicController {
  constructor(private readonly delivery: DeliveryService) {}

  @Get('delivery')
  @ApiOperation({ summary: 'Регионы, способы доставки и пункты самовывоза' })
  list() {
    return this.delivery.listPublic();
  }
}
