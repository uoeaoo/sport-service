import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PERMISSIONS } from '../../common/constants/permissions';
import { Public } from '../../common/decorators/public.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { requestMeta } from '../../common/utils/request-meta.util';
import { ArticlesService } from './articles.service';
import { PromotionsService } from './promotions.service';
import {
  CreateArticleDto,
  CreatePromotionDto,
  UpdateArticleDto,
  UpdatePromotionDto,
} from './dto/content.dto';

class QueryArticlesDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

class QueryPromotionsDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true' || value === '1')
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

@ApiTags('articles')
@ApiBearerAuth()
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CONTENT_READ)
  list(@Query() query: QueryArticlesDto) {
    return this.articlesService.list(query, false);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_READ)
  getOne(@Param('id') id: string) {
    return this.articlesService.getBySlug(id, false);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  create(
    @Body() dto: CreateArticleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.articlesService.create(dto, actor, requestMeta(request));
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateArticleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.articlesService.update(id, dto, actor, requestMeta(request));
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.articlesService.remove(id, actor, requestMeta(request));
  }
}

@ApiTags('promotions')
@ApiBearerAuth()
@Controller('promotions')
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CONTENT_READ)
  list(@Query() query: QueryPromotionsDto) {
    return this.promotionsService.list(query);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  create(
    @Body() dto: CreatePromotionDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.promotionsService.create(dto, actor, requestMeta(request));
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePromotionDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.promotionsService.update(id, dto, actor, requestMeta(request));
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.promotionsService.remove(id, actor, requestMeta(request));
  }
}

/** Публичная часть контента для витрины. */
@ApiTags('catalog')
@Public()
@Controller('catalog')
export class ContentPublicController {
  constructor(
    private readonly articlesService: ArticlesService,
    private readonly promotionsService: PromotionsService,
  ) {}

  @Get('articles')
  @ApiOperation({ summary: 'Опубликованные статьи' })
  articles(@Query() query: QueryArticlesDto) {
    return this.articlesService.list(query, true);
  }

  @Get('articles/:slug')
  @ApiOperation({ summary: 'Статья по slug' })
  article(@Param('slug') slug: string) {
    return this.articlesService.getBySlug(slug, true);
  }

  @Get('promotions')
  @ApiOperation({ summary: 'Активные акции' })
  promotions() {
    return this.promotionsService.listActive();
  }
}
