import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { PaginationQueryDto, paginate, offsetOf, type PaginatedResult } from '../../common/dto/pagination.dto';
import { AuditLog, type AuditLogDocument } from './schemas/audit-log.schema';

export interface AuditEntry {
  action: string;
  entity?: string;
  entityId?: string | Types.ObjectId;
  meta?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  actor?: Pick<AuthenticatedUser, 'id' | 'role'> | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(@InjectModel(AuditLog.name) private readonly auditModel: Model<AuditLogDocument>) {}

  /** Журнал не должен ломать основную операцию — ошибки только логируются. */
  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.auditModel.create({
        userId: entry.actor?.id ? new Types.ObjectId(entry.actor.id) : null,
        userRole: entry.actor?.role ?? null,
        action: entry.action,
        entity: entry.entity ?? null,
        entityId: entry.entityId ? String(entry.entityId) : null,
        meta: entry.meta ?? null,
        ip: entry.ip ?? null,
        userAgent: entry.userAgent ?? null,
      });
    } catch (error) {
      this.logger.error(
        `Не удалось записать действие ${entry.action}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async list(
    query: PaginationQueryDto & { userId?: string; action?: string },
  ): Promise<PaginatedResult<AuditLogDocument>> {
    const filter: Record<string, unknown> = {};
    if (query.userId && Types.ObjectId.isValid(query.userId)) {
      filter.userId = new Types.ObjectId(query.userId);
    }
    if (query.action) filter.action = query.action;

    const [items, total] = await Promise.all([
      this.auditModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(offsetOf(query))
        .limit(query.limit)
        .exec(),
      this.auditModel.countDocuments(filter).exec(),
    ]);
    return paginate(items, total, query.page, query.limit);
  }
}
