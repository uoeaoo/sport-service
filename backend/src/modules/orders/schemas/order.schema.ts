import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type OrderDocument = HydratedDocument<Order>;

export const ORDER_STATUSES = {
  PLACED: 'PLACED',
  ACCEPTED: 'ACCEPTED',
  ASSEMBLED: 'ASSEMBLED',
  SHIPPED: 'SHIPPED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type OrderStatus = (typeof ORDER_STATUSES)[keyof typeof ORDER_STATUSES];

export const PAYMENT_STATUSES = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
} as const;

export type PaymentStatus =
  (typeof PAYMENT_STATUSES)[keyof typeof PAYMENT_STATUSES];

@Schema({ _id: false })
export class OrderVariant {
  @Prop({ type: String, required: true })
  label!: string;

  @Prop({ type: String, required: true })
  value!: string;
}

const OrderVariantSchema = SchemaFactory.createForClass(OrderVariant);

@Schema({ _id: false })
export class OrderRequisites {
  @Prop({ type: String, default: '', trim: true })
  companyName?: string;

  @Prop({ type: String, default: '', trim: true })
  inn?: string;

  @Prop({ type: String, default: '', trim: true })
  kpp?: string;

  @Prop({ type: String, default: '', trim: true })
  ogrn?: string;

  @Prop({ type: String, default: '', trim: true })
  legalAddress?: string;

  @Prop({ type: String, default: '', trim: true })
  bankName?: string;

  @Prop({ type: String, default: '', trim: true })
  bik?: string;

  @Prop({ type: String, default: '', trim: true })
  account?: string;
}

const OrderRequisitesSchema = SchemaFactory.createForClass(OrderRequisites);

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: Types.ObjectId, ref: 'Product', default: null })
  product!: Types.ObjectId | null;

  /** Снимок названия: товар могут переименовать или удалить. */
  @Prop({ type: String, required: true })
  name!: string;

  @Prop({ type: Number, required: true, min: 0 })
  priceMinor!: number;

  @Prop({ type: Number, required: true, min: 1 })
  quantity!: number;

  @Prop({ type: Number, required: true, min: 0 })
  totalMinor!: number;

  @Prop({ type: [OrderVariantSchema], default: [] })
  variant!: OrderVariant[];
}

export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ _id: false })
export class OrderStatusChange {
  @Prop({ type: String, required: true })
  status!: string;

  @Prop({ type: Date, default: Date.now })
  changedAt!: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  changedBy!: Types.ObjectId | null;
}

export const OrderStatusChangeSchema =
  SchemaFactory.createForClass(OrderStatusChange);

@Schema({ timestamps: true, collection: 'orders' })
export class Order {
  @Prop({ type: String, required: true, unique: true, index: true })
  number!: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  customer!: Types.ObjectId;

  @Prop({ type: String, default: '', trim: true })
  contactName?: string;

  @Prop({ type: String, default: '', lowercase: true, trim: true })
  contactEmail?: string;

  @Prop({ type: String, default: '', trim: true })
  contactPhone?: string;

  @Prop({ type: Boolean, default: false })
  isGuestOrder!: boolean;

  @Prop({ type: [OrderItemSchema], default: [] })
  items!: OrderItem[];

  @Prop({ type: Number, required: true, min: 0 })
  subtotalMinor!: number;

  /** Суммарная скидка (обычная + по карте лояльности). */
  @Prop({ type: Number, required: true, min: 0, default: 0 })
  discountMinor!: number;

  @Prop({ type: Number, required: true, min: 0, default: 0 })
  deliveryCostMinor!: number;

  @Prop({ type: Number, required: true, min: 0 })
  totalMinor!: number;

  @Prop({ type: Types.ObjectId, ref: 'PaymentMethod', required: true })
  paymentMethod!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'DeliveryMethod', required: true })
  deliveryMethod!: Types.ObjectId;

  /** Снимок: самовывоз или доставка на момент заказа. */
  @Prop({ type: Boolean, default: false })
  deliveryIsPickup!: boolean;

  @Prop({ type: String, default: null })
  deliveryAddress?: string | null;

  @Prop({ type: String, default: '' })
  deliveryMethodName?: string;

  @Prop({ type: String, default: '' })
  paymentMethodName?: string;

  @Prop({ type: OrderRequisitesSchema, default: null })
  requisites?: OrderRequisites | null;

  @Prop({ type: String, default: null, maxlength: 1000 })
  comment?: string | null;

  /** Согласие на обработку ПДн в момент оформления заказа. */
  @Prop({ type: Boolean, default: false })
  personalDataConsent!: boolean;

  @Prop({ type: Date, default: null })
  personalDataConsentAt?: Date | null;

  @Prop({ type: String, default: null })
  personalDataConsentPolicyVersion?: string | null;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(ORDER_STATUSES),
    default: ORDER_STATUSES.PLACED,
    index: true,
  })
  status!: OrderStatus;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(PAYMENT_STATUSES),
    default: PAYMENT_STATUSES.PENDING,
    index: true,
  })
  paymentStatus!: PaymentStatus;

  @Prop({ type: [OrderStatusChangeSchema], default: [] })
  statusHistory!: OrderStatusChange[];

  @Prop({ type: [OrderStatusChangeSchema], default: [] })
  paymentStatusHistory!: OrderStatusChange[];

  @Prop({ type: Date, default: null })
  paidAt?: Date | null;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ customer: 1, createdAt: -1 });
