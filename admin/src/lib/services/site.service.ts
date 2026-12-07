import { api } from '../api/client';
import type {
  BannerSlide,
  FaqItem,
  SiteSettings,
} from '../api/types';

export interface BannerPayload {
  title: string;
  subtitle?: string;
  imageUrl: string;
  imageAlt?: string;
  textColor?: string;
  badgeText?: string;
  badgeTextColor?: string;
  badgeBackgroundColor?: string;
  badgeBorderColor?: string;
  buttons?: { label: string; href: string; style: string }[];
  isActive?: boolean;
  sortOrder?: number;
}

export interface FaqPayload {
  question: string;
  answer: string;
  isActive?: boolean;
  sortOrder?: number;
}

export interface BannerUploadResult {
  url: string;
  filename: string;
  width: number;
  height: number;
  size: number;
}

export const siteService = {
  banners: (): Promise<BannerSlide[]> => api.get<BannerSlide[]>('/banners'),

  createBanner: (payload: BannerPayload): Promise<BannerSlide> =>
    api.post<BannerSlide>('/banners', payload),

  updateBanner: (id: string, payload: Partial<BannerPayload>): Promise<BannerSlide> =>
    api.patch<BannerSlide>(`/banners/${id}`, payload),

  deleteBanner: (id: string): Promise<void> => api.delete<void>(`/banners/${id}`),

  uploadBanner: async (file: File): Promise<BannerUploadResult> => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<BannerUploadResult>('/uploads/banner', undefined, { formData });
  },

  faq: (): Promise<FaqItem[]> => api.get<FaqItem[]>('/faq'),

  createFaq: (payload: FaqPayload): Promise<FaqItem> => api.post<FaqItem>('/faq', payload),

  updateFaq: (id: string, payload: Partial<FaqPayload>): Promise<FaqItem> =>
    api.patch<FaqItem>(`/faq/${id}`, payload),

  deleteFaq: (id: string): Promise<void> => api.delete<void>(`/faq/${id}`),

  settings: (): Promise<SiteSettings> => api.get<SiteSettings>('/site-settings'),

  updateSettings: (payload: Partial<SiteSettings>): Promise<SiteSettings> =>
    api.patch<SiteSettings>('/site-settings', payload),
};
