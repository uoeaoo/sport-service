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
import { LegalService } from './legal.service';
import {
  CreateLegalDocumentDto,
  UpdateLegalDocumentDto,
} from './dto/legal.dto';

@ApiTags('legal')
@ApiBearerAuth()
@Controller('legal')
export class LegalController {
  constructor(private readonly legalService: LegalService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CONTENT_READ)
  @ApiOperation({
    summary: 'Все юридические документы (админка), включая скрытые',
  })
  list() {
    return this.legalService.list(true);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_READ)
  @ApiOperation({ summary: 'Документ с HTML-содержимым' })
  getOne(@Param('id') id: string) {
    return this.legalService.getById(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  @ApiOperation({ summary: 'Создать документ (правила ПДн, политика, куки)' })
  create(
    @Body() dto: CreateLegalDocumentDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.legalService.create(dto, actor, requestMeta(request));
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  @ApiOperation({ summary: 'Изменить документ или переключить видимость' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateLegalDocumentDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.legalService.update(id, dto, actor, requestMeta(request));
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  @ApiOperation({ summary: 'Удалить документ' })
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.legalService.remove(id, actor, requestMeta(request));
  }
}

/** Публичные страницы для витрины: только документы с включённым отображением. */
@ApiTags('catalog')
@Public()
@Controller('catalog')
export class LegalPublicController {
  constructor(private readonly legalService: LegalService) {}

  @Get('legal')
  @ApiOperation({ summary: 'Список опубликованных документов (для футера)' })
  list() {
    return this.legalService.list(false);
  }

  @Get('legal/:slug')
  @ApiOperation({ summary: 'Документ по slug с HTML для отрисовки' })
  bySlug(@Param('slug') slug: string) {
    return this.legalService.getVisibleBySlug(slug);
  }
}
