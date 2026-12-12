import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ContactRequestDocument = HydratedDocument<ContactRequest>;

export const REQUEST_SOURCES = {
  CALLBACK: 'CALLBACK',
  PRICE_MATCH: 'PRICE_MATCH',
  DELIVERY_CONSULT: 'DELIVERY_CONSULT',
  CONTACT: 'CONTACT',
} as const;

export type RequestSource =
  (typeof REQUEST_SOURCES)[keyof typeof REQUEST_SOURCES];

export const REQUEST_STATUSES = {
  NEW: 'NEW',
  IN_PROGRESS: 'IN_PROGRESS',
  DONE: 'DONE',
  // Старый статус до появления «в работе» — оставляем для чтения старых заявок.
  READ: 'READ',
} as const;
export type RequestStatus =
  (typeof REQUEST_STATUSES)[keyof typeof REQUEST_STATUSES];

@Schema({ timestamps: true, collection: 'contact_requests' })
export class ContactRequest {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, trim: true })
  phone!: string;

  @Prop({ type: String, default: '', lowercase: true, trim: true })
  email?: string;

  @Prop({ type: String, default: '', trim: true })
  message?: string;

  @Prop({ type: String, default: '', trim: true, maxlength: 300 })
  sourcePage?: string;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(REQUEST_SOURCES),
    index: true,
  })
  source!: RequestSource;

  @Prop({
    type: String,
    default: REQUEST_STATUSES.NEW,
    enum: Object.values(REQUEST_STATUSES),
    index: true,
  })
  status!: RequestStatus;

  @Prop({ type: Boolean, default: false })
  personalDataConsent!: boolean;

  @Prop({ type: String, default: '', trim: true, maxlength: 1000 })
  comment?: string;

  @Prop({
    type: [
      {
        status: { type: String, enum: Object.values(REQUEST_STATUSES) },
        comment: { type: String, default: '' },
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: Types.ObjectId, ref: 'User', default: null },
      },
    ],
    default: [],
  })
  statusHistory?: {
    status: RequestStatus;
    comment?: string;
    changedAt?: Date;
    changedBy?: Types.ObjectId | null;
  }[];

  @Prop({ type: Date, default: null })
  readAt?: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  readBy?: Types.ObjectId | null;
}

export const ContactRequestSchema =
  SchemaFactory.createForClass(ContactRequest);
ContactRequestSchema.index({ status: 1, createdAt: -1 });
