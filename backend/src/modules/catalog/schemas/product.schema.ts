import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ProductDocument = HydratedDocument<Product>;

export const PRODUCT_STATUSES = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;

export type ProductStatus =
  (typeof PRODUCT_STATUSES)[keyof typeof PRODUCT_STATUSES];

@Schema({ timestamps: true, collection: 'products' })
export class Product {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, unique: true, index: true, trim: true })
  slug!: string;

  @Prop({ type: String, default: null })
  description?: string | null;

  @Prop({ type: String, default: null })
  shortDescription?: string | null;

  /** Цена в копейках — без ошибок округления float. */
  @Prop({ type: Number, required: true, min: 0 })
  priceMinor!: number;

  /** Скидка в процентах, 0..100. */
  @Prop({ type: Number, default: null, min: 0, max: 100 })
  discountPercent?: number | null;

  /** Дополнительная скидка по карте лояльности, 0..100. */
  @Prop({ type: Number, default: null, min: 0, max: 100 })
  loyaltyDiscountPercent?: number | null;

  @Prop({ type: Number, required: true, min: 0, default: 0 })
  stock!: number;

  @Prop({ type: Types.ObjectId, ref: 'Category', required: true, index: true })
  category!: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Subcategory',
    required: true,
    index: true,
  })
  subcategory!: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    enum: Object.values(PRODUCT_STATUSES),
    default: PRODUCT_STATUSES.ACTIVE,
  })
  status!: ProductStatus;

  /** Маркетинговые метки: новинка, хит, распродажа. */
  @Prop({ type: Boolean, default: false })
  isNew!: boolean;

  @Prop({ type: Boolean, default: false })
  isHit!: boolean;

  @Prop({ type: Boolean, default: false })
  isSale!: boolean;

  /** Ссылки на изображения: внешние URL или файлы из /uploads. */
  @Prop({ type: [String], default: [] })
  images!: string[];
}

export const ProductSchema = SchemaFactory.createForClass(Product);
ProductSchema.index({ status: 1, createdAt: -1 });
ProductSchema.index({ name: 'text', description: 'text' });
