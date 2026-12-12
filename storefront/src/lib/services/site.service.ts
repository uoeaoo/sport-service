import { api } from '../api/client';
import type {
  Article,
  BannerSlide,
  DeliveryRegion,
  FaqItem,
  LegalDocument,
  LegalDocumentListItem,
  Promotion,
  SiteSettings,
} from '../api/types';

export const siteService = {
  banners: (): Promise<BannerSlide[]> => api.get<BannerSlide[]>('/site/banners'),
  faq: (): Promise<FaqItem[]> => api.get<FaqItem[]>('/site/faq'),
  settings: (): Promise<SiteSettings> => api.get<SiteSettings>('/site/settings'),
  delivery: (): Promise<DeliveryRegion[]> => api.get<DeliveryRegion[]>('/site/delivery'),
  promotions: (): Promise<Promotion[]> => api.get<Promotion[]>('/catalog/promotions'),
  articles: (limit = 12): Promise<{ items: Article[]; total: number; pages: number }> =>
    api.get('/catalog/articles', { limit }),
  article: (slug: string): Promise<Article> =>
    api.get<Article>(`/catalog/articles/${encodeURIComponent(slug)}`),
  legal: (): Promise<LegalDocumentListItem[]> =>
    api.get<LegalDocumentListItem[]>('/catalog/legal'),
  legalDocument: (slug: string): Promise<LegalDocument> =>
    api.get<LegalDocument>(`/catalog/legal/${encodeURIComponent(slug)}`),
};
