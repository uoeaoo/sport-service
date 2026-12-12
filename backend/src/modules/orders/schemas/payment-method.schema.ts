import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PaymentMethodDocument = HydratedDocument<PaymentMethod>;

@Schema({ timestamps: true, collection: 'payment_methods' })
export class PaymentMethod {
  @Prop({ type: String, required: true, trim: true, unique: true })
  name!: string;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;

  /** Для оплаты по реквизитам запрашиваем ИНН и данные компании. */
  @Prop({ type: Boolean, default: false })
  requiresRequisites!: boolean;
}

export const PaymentMethodSchema = SchemaFactory.createForClass(PaymentMethod);
