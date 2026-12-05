import { api } from '../api/client';
import type { LoyaltyCard } from '../api/types';

export interface LoyaltyCardPayload {
  name: string;
  discountPercent: number;
  isActive?: boolean;
  sortOrder?: number;
}

export const loyaltyService = {
  list: (): Promise<LoyaltyCard[]> => api.get<LoyaltyCard[]>('/loyalty-cards'),

  create: (payload: LoyaltyCardPayload): Promise<LoyaltyCard> =>
    api.post<LoyaltyCard>('/loyalty-cards', payload),

  update: (id: string, payload: Partial<LoyaltyCardPayload>): Promise<LoyaltyCard> =>
    api.patch<LoyaltyCard>(`/loyalty-cards/${id}`, payload),

  remove: (id: string): Promise<void> => api.delete<void>(`/loyalty-cards/${id}`),
};
