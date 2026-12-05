import { api } from '../api/client';
import type { AuditLogItem, Paginated } from '../api/types';

export interface AuditQuery {
  page?: number;
  limit?: number;
  action?: string;
  category?: string;
  userRole?: string;
}

export const auditService = {
  list: (query: AuditQuery): Promise<Paginated<AuditLogItem>> =>
    api.get<Paginated<AuditLogItem>>('/audit-logs', {
      query: {
        page: query.page,
        limit: query.limit,
        action: query.action || undefined,
        category: query.category || undefined,
        userRole: query.userRole || undefined,
      },
    }),
};
