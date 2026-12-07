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
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { SiteService } from './site.service';
import { bannerView, faqView, settingsView } from './site.mapper';
import {
  CreateBannerDto,
  CreateFaqItemDto,
  UpdateBannerDto,
  UpdateFaqItemDto,
  UpdateSiteSettingsDto,
} from './dto/site.dto';

@ApiTags('banners')
@ApiBearerAuth()
@Controller('banners')
export class BannersController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CONTENT_READ)
  @ApiOperation({ summary: 'Все слайды баннера (включая выключенные)' })
  async list() {
    const banners = await this.siteService.listBanners(true);
    return banners.map(bannerView);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  async create(
    @Body() dto: CreateBannerDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const banner = await this.siteService.createBanner(
      dto,
      actor,
      requestMeta(request),
    );
    return bannerView(banner);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateBannerDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const banner = await this.siteService.updateBanner(
      id,
      dto,
      actor,
      requestMeta(request),
    );
    return bannerView(banner);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.siteService.removeBanner(id, actor, requestMeta(request));
  }
}

@ApiTags('faq')
@ApiBearerAuth()
@Controller('faq')
export class FaqController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CONTENT_READ)
  @ApiOperation({ summary: 'Все вопросы FAQ (включая выключенные)' })
  async list() {
    const items = await this.siteService.listFaq(true);
    return items.map(faqView);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  async create(
    @Body() dto: CreateFaqItemDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const item = await this.siteService.createFaq(
      dto,
      actor,
      requestMeta(request),
    );
    return faqView(item);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateFaqItemDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const item = await this.siteService.updateFaq(
      id,
      dto,
      actor,
      requestMeta(request),
    );
    return faqView(item);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CONTENT_WRITE)
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.siteService.removeFaq(id, actor, requestMeta(request));
  }
}

@ApiTags('site-settings')
@ApiBearerAuth()
@Controller('site-settings')
export class SiteSettingsController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.SETTINGS_READ)
  async get() {
    const settings = await this.siteService.getSettings();
    return settingsView(settings);
  }

  @Patch()
  @RequirePermissions(PERMISSIONS.SETTINGS_WRITE)
  async update(
    @Body() dto: UpdateSiteSettingsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const settings = await this.siteService.updateSettings(
      dto,
      actor,
      requestMeta(request),
    );
    return settingsView(settings);
  }
}
