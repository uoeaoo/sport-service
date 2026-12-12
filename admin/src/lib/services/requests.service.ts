import { api } from '../api/client';
import type { ContactRequest } from '../api/types';

export const requestsService = {
  list: (status?: 'NEW' | 'READ'): Promise<{ items: ContactRequest[]; unread: number }> =>
    api.get('/admin/requests', { query: status ? { status } : undefined }),
  unread: (): Promise<{ unread: number }> => api.get('/admin/requests/unread-count'),
  markRead: (id: string): Promise<ContactRequest> =>
    api.patch(`/admin/requests/${id}/read`, {}),
  markAllRead: (): Promise<{ message: string }> =>
    api.patch('/admin/requests/read-all', {}),
};
