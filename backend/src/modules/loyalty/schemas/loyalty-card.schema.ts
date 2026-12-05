import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type LoyaltyCardDocument = HydratedDocument<LoyaltyCard>;

/** Справочник карт лояльности: название и размер скидки. */
@Schema({ timestamps: true, collection: 'loyalty_cards' })
export class LoyaltyCard {
  @Prop({ type: String, required: true, unique: true, trim: true })
  name!: string;

  @Prop({ type: Number, required: true, min: 0, max: 100 })
  discountPercent!: number;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;
}

export const LoyaltyCardSchema = SchemaFactory.createForClass(LoyaltyCard);
