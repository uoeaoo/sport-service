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
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { LoyaltyService } from './loyalty.service';
import {
  CreateLoyaltyCardDto,
  UpdateLoyaltyCardDto,
} from './dto/loyalty-card.dto';

@ApiTags('loyalty')
@ApiBearerAuth()
@Controller('loyalty-cards')
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.LOYALTY_READ)
  @ApiOperation({ summary: 'Список карт лояльности' })
  async list() {
    const cards = await this.loyaltyService.list();
    return cards.map((card) => ({
      id: card._id.toString(),
      name: card.name,
      discountPercent: card.discountPercent,
      isActive: card.isActive,
      sortOrder: card.sortOrder,
    }));
  }

  @Post()
  @RequirePermissions(PERMISSIONS.LOYALTY_WRITE)
  @ApiOperation({ summary: 'Создать карту лояльности (название + скидка)' })
  async create(
    @Body() dto: CreateLoyaltyCardDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const card = await this.loyaltyService.create(
      dto,
      actor,
      requestMeta(request),
    );
    return {
      id: card._id.toString(),
      name: card.name,
      discountPercent: card.discountPercent,
      isActive: card.isActive,
      sortOrder: card.sortOrder,
    };
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.LOYALTY_WRITE)
  @ApiOperation({ summary: 'Изменить карту или её активность' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateLoyaltyCardDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const card = await this.loyaltyService.update(
      id,
      dto,
      actor,
      requestMeta(request),
    );
    return {
      id: card._id.toString(),
      name: card.name,
      discountPercent: card.discountPercent,
      isActive: card.isActive,
      sortOrder: card.sortOrder,
    };
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.LOYALTY_WRITE)
  @ApiOperation({ summary: 'Удалить карту (если не выдана клиентам)' })
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.loyaltyService.remove(id, actor, requestMeta(request));
  }
}
