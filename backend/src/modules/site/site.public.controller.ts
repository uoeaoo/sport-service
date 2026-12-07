import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { SiteService } from './site.service';
import { bannerView, faqView, settingsView } from './site.mapper';

/** Публичные данные главной страницы: баннеры, FAQ, контакты. */
@ApiTags('site')
@Public()
@Controller('site')
export class SitePublicController {
  constructor(private readonly siteService: SiteService) {}

  @Get('banners')
  @ApiOperation({ summary: 'Активные слайды главного баннера' })
  async banners() {
    const banners = await this.siteService.listBanners(false);
    return banners.map(bannerView);
  }

  @Get('faq')
  @ApiOperation({ summary: 'Опубликованные вопросы и ответы' })
  async faq() {
    const items = await this.siteService.listFaq(false);
    return items.map(faqView);
  }

  @Get('settings')
  @ApiOperation({ summary: 'Контакты, график и соцсети магазина' })
  async settings() {
    const settings = await this.siteService.getSettings();
    return settingsView(settings);
  }
}
