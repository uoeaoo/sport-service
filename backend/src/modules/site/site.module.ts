import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SiteService } from './site.service';
import { SitePublicController } from './site.public.controller';
import {
  BannersController,
  FaqController,
  SiteSettingsController,
} from './site.admin.controller';
import { BannerSlide, BannerSlideSchema } from './schemas/banner.schema';
import { FaqItem, FaqItemSchema } from './schemas/faq-item.schema';
import {
  SiteSettings,
  SiteSettingsSchema,
} from './schemas/site-settings.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BannerSlide.name, schema: BannerSlideSchema },
      { name: FaqItem.name, schema: FaqItemSchema },
      { name: SiteSettings.name, schema: SiteSettingsSchema },
    ]),
  ],
  controllers: [
    SitePublicController,
    BannersController,
    FaqController,
    SiteSettingsController,
  ],
  providers: [SiteService],
  exports: [SiteService],
})
export class SiteModule {}
