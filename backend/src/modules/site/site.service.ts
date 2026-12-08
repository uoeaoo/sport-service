import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import { AuditService } from '../audit/audit.service';
import { BannerSlide, type BannerSlideDocument } from './schemas/banner.schema';
import { FaqItem, type FaqItemDocument } from './schemas/faq-item.schema';
import {
  SiteSettings,
  type SiteSettingsDocument,
} from './schemas/site-settings.schema';
import type {
  CreateBannerDto,
  CreateFaqItemDto,
  UpdateBannerDto,
  UpdateFaqItemDto,
  UpdateSiteSettingsDto,
} from './dto/site.dto';

@Injectable()
export class SiteService {
  constructor(
    @InjectModel(BannerSlide.name)
    private readonly bannerModel: Model<BannerSlideDocument>,
    @InjectModel(FaqItem.name)
    private readonly faqModel: Model<FaqItemDocument>,
    @InjectModel(SiteSettings.name)
    private readonly settingsModel: Model<SiteSettingsDocument>,
    private readonly audit: AuditService,
  ) {}

  // --- Баннеры ---------------------------------------------------------

  async listBanners(includeInactive = true): Promise<BannerSlideDocument[]> {
    const filter = includeInactive ? {} : { isActive: true };
    return this.bannerModel
      .find(filter)
      .sort({ sortOrder: 1, createdAt: 1 })
      .exec();
  }

  async getBanner(id: string): Promise<BannerSlideDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Слайд не найден');
    const banner = await this.bannerModel.findById(id).exec();
    if (!banner) throw new NotFoundException('Слайд не найден');
    return banner;
  }

  async createBanner(
    dto: CreateBannerDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<BannerSlideDocument> {
    const banner = await this.bannerModel.create({
      ...dto,
      buttons: dto.buttons ?? [],
    });

    await this.audit.record({
      actor,
      action: 'banner.create',
      entity: 'banner',
      entityId: banner._id.toString(),
      meta: { title: banner.title },
      ...meta,
    });
    return banner;
  }

  async updateBanner(
    id: string,
    dto: UpdateBannerDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<BannerSlideDocument> {
    const banner = await this.getBanner(id);
    banner.set(dto);
    await banner.save();

    await this.audit.record({
      actor,
      action: 'banner.update',
      entity: 'banner',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return banner;
  }

  async removeBanner(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const banner = await this.getBanner(id);
    await banner.deleteOne();
    await this.audit.record({
      actor,
      action: 'banner.delete',
      entity: 'banner',
      entityId: id,
      meta: { title: banner.title },
      ...meta,
    });
  }

  // --- FAQ -------------------------------------------------------------

  async listFaq(includeInactive = true): Promise<FaqItemDocument[]> {
    const filter = includeInactive ? {} : { isActive: true };
    return this.faqModel
      .find(filter)
      .sort({ sortOrder: 1, createdAt: 1 })
      .exec();
  }

  async getFaq(id: string): Promise<FaqItemDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Вопрос не найден');
    const item = await this.faqModel.findById(id).exec();
    if (!item) throw new NotFoundException('Вопрос не найден');
    return item;
  }

  async createFaq(
    dto: CreateFaqItemDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<FaqItemDocument> {
    const item = await this.faqModel.create(dto);
    await this.audit.record({
      actor,
      action: 'faq.create',
      entity: 'faq',
      entityId: item._id.toString(),
      meta: { question: item.question },
      ...meta,
    });
    return item;
  }

  async updateFaq(
    id: string,
    dto: UpdateFaqItemDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<FaqItemDocument> {
    const item = await this.getFaq(id);
    item.set(dto);
    await item.save();

    await this.audit.record({
      actor,
      action: 'faq.update',
      entity: 'faq',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return item;
  }

  async removeFaq(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const item = await this.getFaq(id);
    await item.deleteOne();
    await this.audit.record({
      actor,
      action: 'faq.delete',
      entity: 'faq',
      entityId: id,
      meta: { question: item.question },
      ...meta,
    });
  }

  // --- Контакты и соцсети ----------------------------------------------

  async getSettings(): Promise<SiteSettingsDocument> {
    const settings = await this.settingsModel
      .findOneAndUpdate(
        { key: 'main' },
        { $setOnInsert: { key: 'main' } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .exec();
    return settings;
  }

  async updateSettings(
    dto: UpdateSiteSettingsDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<SiteSettingsDocument> {
    const settings = await this.getSettings();
    if (dto.phones !== undefined) settings.phones = dto.phones as never;
    if (dto.emails !== undefined) settings.emails = dto.emails as never;
    if (dto.addresses !== undefined)
      settings.addresses = dto.addresses as never;
    if (dto.schedule !== undefined) settings.schedule = dto.schedule as never;
    if (dto.socials !== undefined) settings.socials = dto.socials;
    if (dto.mapAddress !== undefined) settings.mapAddress = dto.mapAddress;
    await settings.save();

    await this.audit.record({
      actor,
      action: 'site_settings.update',
      entity: 'site_settings',
      entityId: settings._id.toString(),
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return settings;
  }
}
