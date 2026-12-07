import { api } from '../api/client';
import type { BannerSlide, FaqItem, SiteSettings } from '../api/types';

export const siteService = {
  banners: (): Promise<BannerSlide[]> => api.get<BannerSlide[]>('/site/banners'),
  faq: (): Promise<FaqItem[]> => api.get<FaqItem[]>('/site/faq'),
  settings: (): Promise<SiteSettings> => api.get<SiteSettings>('/site/settings'),
};
