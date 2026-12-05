import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

/**
 * Категории журналов:
 * - SECURITY — события безопасности ИСПДн (Приказ ФСТЭК № 21);
 * - CONSENT — согласия на обработку ПДн (152-ФЗ), доказательства для проверок;
 * - GENERAL — прочие действия персонала.
 * Срок хранения у категорий разный, см. AUDIT_RETENTION_DAYS / CONSENT_RETENTION_DAYS.
 */
export const AUDIT_CATEGORIES = {
  SECURITY: 'SECURITY',
  CONSENT: 'CONSENT',
  GENERAL: 'GENERAL',
} as const;

export type AuditCategory =
  (typeof AUDIT_CATEGORIES)[keyof typeof AUDIT_CATEGORIES];

@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'audit_logs',
})
export class AuditLog {
  @Prop({ type: Types.ObjectId, ref: 'User', default: null, index: true })
  userId?: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  userRole?: string | null;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(AUDIT_CATEGORIES),
    default: AUDIT_CATEGORIES.SECURITY,
    index: true,
  })
  category!: AuditCategory;

  /** Например: auth.login, product.create, order.status.update */
  @Prop({ type: String, required: true, index: true })
  action!: string;

  @Prop({ type: String, default: null })
  entity?: string | null;

  @Prop({ type: String, default: null })
  entityId?: string | null;

  @Prop({ type: Object, default: null })
  meta?: Record<string, unknown> | null;

  @Prop({ type: String, default: null })
  ip?: string | null;

  @Prop({ type: String, default: null })
  userAgent?: string | null;

  /** Вычисляется при записи: createdAt + срок хранения категории. */
  @Prop({ type: Date, required: true })
  expiresAt!: Date;

  createdAt?: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ createdAt: -1 });
// Обычный индекс для ежедневной очистки (см. AuditCleanupService).
// Имя отличается от прежнего TTL-индекса expiresAt_1, чтобы не конфликтовать при старте.
AuditLogSchema.index({ expiresAt: 1 }, { name: 'audit_expires_at' });
