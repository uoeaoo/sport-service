import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ timestamps: { createdAt: true, updatedAt: false }, collection: 'audit_logs' })
export class AuditLog {
  @Prop({ type: Types.ObjectId, ref: 'User', default: null, index: true })
  userId?: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  userRole?: string | null;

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

  createdAt?: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ createdAt: -1 });
