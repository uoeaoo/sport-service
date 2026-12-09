import { api } from '../api/client';
import type { DeliveryRegion } from '../api/types';

export interface DeliveryRegionPayload {
  name: string;
  isActive?: boolean;
  sortOrder?: number;
  options?: Array<{ name: string; time?: string; cost?: number; note?: string }>;
  pickupPoints?: Array<{
    name: string;
    address: string;
    phone?: string;
    schedule?: string;
  }>;
}

export const deliveryService = {
  regions: (): Promise<DeliveryRegion[]> =>
    api.get<DeliveryRegion[]>('/delivery-regions'),

  create: (payload: DeliveryRegionPayload): Promise<DeliveryRegion> =>
    api.post<DeliveryRegion>('/delivery-regions', payload),

  update: (
    id: string,
    payload: Partial<DeliveryRegionPayload>,
  ): Promise<DeliveryRegion> => api.patch<DeliveryRegion>(`/delivery-regions/${id}`, payload),

  remove: (id: string): Promise<void> => api.delete<void>(`/delivery-regions/${id}`),
};
