import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type DeliveryRegionDocument = HydratedDocument<DeliveryRegion>;

@Schema({ _id: false })
export class DeliveryOption {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, default: '', trim: true })
  time?: string;

  @Prop({ type: Number, default: 0, min: 0 })
  costMinor!: number;

  @Prop({ type: String, default: '', trim: true })
  note?: string;
}

const DeliveryOptionSchema = SchemaFactory.createForClass(DeliveryOption);

@Schema({ _id: false })
export class PickupPoint {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, trim: true })
  address!: string;

  @Prop({ type: String, default: '', trim: true })
  phone?: string;

  @Prop({ type: String, default: '', trim: true })
  schedule?: string;
}

const PickupPointSchema = SchemaFactory.createForClass(PickupPoint);

@Schema({ timestamps: true, collection: 'delivery_regions' })
export class DeliveryRegion {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, unique: true, index: true, trim: true })
  slug!: string;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;

  @Prop({ type: [DeliveryOptionSchema], default: [] })
  options!: DeliveryOption[];

  @Prop({ type: [PickupPointSchema], default: [] })
  pickupPoints!: PickupPoint[];
}

export const DeliveryRegionSchema =
  SchemaFactory.createForClass(DeliveryRegion);
