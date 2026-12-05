import { api } from '../api/client';
import type { Paginated, PermissionGroup, StaffUser } from '../api/types';

export interface StaffPayload {
  login: string;
  password?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
  permissions?: string[];
  isActive?: boolean;
}

export interface StaffQuery {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: '' | 'true' | 'false';
}

export const usersService = {
  list: (query: StaffQuery): Promise<Paginated<StaffUser>> =>
    api.get<Paginated<StaffUser>>('/users', {
      query: {
        page: query.page,
        limit: query.limit,
        search: query.search || undefined,
        isActive: query.isActive === '' ? undefined : query.isActive,
      },
    }),

  create: (payload: StaffPayload): Promise<StaffUser> => api.post<StaffUser>('/users', payload),

  update: (id: string, payload: Partial<StaffPayload>): Promise<StaffUser> =>
    api.patch<StaffUser>(`/users/${id}`, payload),

  deactivate: (id: string): Promise<void> => api.delete<void>(`/users/${id}`),

  permissions: (): Promise<PermissionGroup[]> => api.get<PermissionGroup[]>('/users/permissions'),

  revokeSessions: (userId: string): Promise<{ message: string }> =>
    api.post<{ message: string }>(`/auth/sessions/${userId}/revoke`, {}),
};
