import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import {
  PaginationQueryDto,
  offsetOf,
  paginate,
  type PaginatedResult,
} from '../../common/dto/pagination.dto';
import { AppConfigService } from '../../config/app-config.service';
import {
  AUDIT_CATEGORIES,
  AuditLog,
  type AuditCategory,
  type AuditLogDocument,
} from './schemas/audit-log.schema';

export interface AuditEntry {
  action: string;
  /** По умолчанию SECURITY; согласия пишем с CONSENT. */
  category?: AuditCategory;
  entity?: string;
  entityId?: string | Types.ObjectId;
  meta?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  actor?: Pick<AuthenticatedUser, 'id' | 'role'> | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditModel: Model<AuditLogDocument>,
    private readonly config: AppConfigService,
  ) {}

  /**
   * Срок хранения зависит от категории: согласия храним дольше
   * (по умолчанию 3 года), журнал безопасности — год.
   */
  private expiresAt(category: AuditCategory): Date {
    const days =
      category === AUDIT_CATEGORIES.CONSENT
        ? this.config.audit.consentRetentionDays
        : this.config.audit.retentionDays;
    return new Date(Date.now() + days * DAY_MS);
  }

  /**
   * Журнал не должен ломать основную операцию, но и терять события молча нельзя:
   * делаем до трёх попыток, а при полном отказе пишем событие в лог целиком
   * (AUDIT_FALLBACK) — оттуда его можно восстановить вручную.
   */
  async record(entry: AuditEntry): Promise<void> {
    const category = entry.category ?? AUDIT_CATEGORIES.SECURITY;
    const payload = {
      userId: entry.actor?.id ? new Types.ObjectId(entry.actor.id) : null,
      userRole: entry.actor?.role ?? null,
      category,
      action: entry.action,
      entity: entry.entity ?? null,
      entityId: entry.entityId ? String(entry.entityId) : null,
      meta: entry.meta ?? null,
      ip: entry.ip ?? null,
      userAgent: entry.userAgent ?? null,
      expiresAt: this.expiresAt(category),
    };

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        await this.auditModel.create(payload);
        return;
      } catch (error) {
        if (attempt === 3) {
          this.logger.error(
            `AUDIT_FALLBACK ${JSON.stringify(payload)} — ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
      }
    }
  }

  async list(
    query: PaginationQueryDto & {
      userId?: string;
      action?: string;
      category?: AuditCategory;
      userRole?: string;
    },
  ): Promise<PaginatedResult<AuditLogDocument>> {
    const filter: Record<string, unknown> = {};
    if (query.userId && Types.ObjectId.isValid(query.userId)) {
      filter.userId = new Types.ObjectId(query.userId);
    }
    if (query.action) filter.action = query.action;
    if (query.category) filter.category = query.category;
    if (query.userRole) filter.userRole = query.userRole;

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
