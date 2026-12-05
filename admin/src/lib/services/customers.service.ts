import { api } from '../api/client';
import type { Paginated, StaffUser } from '../api/types';

export interface CustomerPayload {
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
  deliveryAddress?: string;
  loyaltyMember?: boolean;
  loyaltyCardNumber?: string;
  loyaltyCardId?: string;
  isActive?: boolean;
}

export interface CustomersQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export const customersService = {
  list: (query: CustomersQuery): Promise<Paginated<StaffUser>> =>
    api.get<Paginated<StaffUser>>('/customers', {
      query: {
        page: query.page,
        limit: query.limit,
        search: query.search || undefined,
      },
    }),

  get: (id: string): Promise<StaffUser> => api.get<StaffUser>(`/customers/${id}`),

  update: (id: string, payload: CustomerPayload): Promise<StaffUser> =>
    api.patch<StaffUser>(`/customers/${id}`, payload),
};
