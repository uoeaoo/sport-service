import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type DeliveryMethodDocument = HydratedDocument<DeliveryMethod>;

@Schema({ timestamps: true, collection: 'delivery_methods' })
export class DeliveryMethod {
  @Prop({ type: String, required: true, trim: true, unique: true })
  name!: string;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  /** Самовывоз: адрес не требуется. */
  @Prop({ type: Boolean, default: false })
  isPickup!: boolean;

  /** Стоимость доставки в копейках (0 — бесплатно). */
  @Prop({ type: Number, default: 0, min: 0 })
  priceMinor!: number;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;
}

export const DeliveryMethodSchema =
  SchemaFactory.createForClass(DeliveryMethod);
