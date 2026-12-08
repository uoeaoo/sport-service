import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PromotionDocument = HydratedDocument<Promotion>;

export const PROMOTION_TARGET_TYPES = {
  CATEGORY: 'CATEGORY',
  SUBCATEGORY: 'SUBCATEGORY',
  PRODUCT: 'PRODUCT',
} as const;

export type PromotionTargetType =
  (typeof PROMOTION_TARGET_TYPES)[keyof typeof PROMOTION_TARGET_TYPES];

@Schema({ _id: false })
export class PromotionTarget {
  @Prop({
    type: String,
    required: true,
    enum: Object.values(PROMOTION_TARGET_TYPES),
  })
  type!: PromotionTargetType;

  @Prop({ type: Types.ObjectId, required: true })
  refId!: Types.ObjectId;
}

export const PromotionTargetSchema =
  SchemaFactory.createForClass(PromotionTarget);

@Schema({ timestamps: true, collection: 'promotions' })
export class Promotion {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true })
  text!: string;

  @Prop({ type: Date, required: true, index: true })
  startsAt!: Date;

  @Prop({ type: Date, required: true, index: true })
  endsAt!: Date;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: [PromotionTargetSchema], default: [] })
  targets!: PromotionTarget[];

  @Prop({ type: String, default: null })
  imageUrl?: string | null;
}

export const PromotionSchema = SchemaFactory.createForClass(Promotion);
PromotionSchema.index({ isActive: 1, startsAt: 1, endsAt: 1 });
