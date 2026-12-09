import { api } from '../api/client';
import type {
  Article,
  LegalDocument,
  LegalDocumentListItem,
  Paginated,
  Promotion,
  PromotionTarget,
} from '../api/types';

export interface ArticlePayload {
  title: string;
  content: string;
  shortDescription?: string;
  coverUrl?: string;
  isPublished?: boolean;
  recommendedProductIds?: string[];
}

export interface LegalPayload {
  title: string;
  content: string;
  isVisible?: boolean;
  sortOrder?: number;
  isConsentDocument?: boolean;
}

export interface PromotionPayload {
  name: string;
  text: string;
  startsAt: string;
  endsAt: string;
  isActive?: boolean;
  targets: PromotionTarget[];
  imageUrl?: string;
}

export const contentService = {
  articles: (query: { page?: number; limit?: number; search?: string }): Promise<Paginated<Article>> =>
    api.get<Paginated<Article>>('/articles', { query }),

  article: (id: string): Promise<Article> => api.get<Article>(`/articles/${id}`),

  createArticle: (payload: ArticlePayload): Promise<Article> =>
    api.post<Article>('/articles', payload),

  updateArticle: (id: string, payload: Partial<ArticlePayload>): Promise<Article> =>
    api.patch<Article>(`/articles/${id}`, payload),

  removeArticle: (id: string): Promise<void> => api.delete<void>(`/articles/${id}`),

  legal: (): Promise<LegalDocumentListItem[]> => api.get<LegalDocumentListItem[]>('/legal'),

  legalDocument: (id: string): Promise<LegalDocument> => api.get<LegalDocument>(`/legal/${id}`),

  createLegal: (payload: LegalPayload): Promise<LegalDocument> =>
    api.post<LegalDocument>('/legal', payload),

  updateLegal: (id: string, payload: Partial<LegalPayload>): Promise<LegalDocument> =>
    api.patch<LegalDocument>(`/legal/${id}`, payload),

  removeLegal: (id: string): Promise<void> => api.delete<void>(`/legal/${id}`),

  promotions: (query: { page?: number; limit?: number; search?: string }): Promise<Paginated<Promotion>> =>
    api.get<Paginated<Promotion>>('/promotions', { query }),

  createPromotion: (payload: PromotionPayload): Promise<Promotion> =>
    api.post<Promotion>('/promotions', payload),

  updatePromotion: (id: string, payload: Partial<PromotionPayload>): Promise<Promotion> =>
    api.patch<Promotion>(`/promotions/${id}`, payload),

  removePromotion: (id: string): Promise<void> => api.delete<void>(`/promotions/${id}`),
};
