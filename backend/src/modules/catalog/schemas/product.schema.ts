import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ProductDocument = HydratedDocument<Product>;

@Schema({ _id: false })
export class ProductAttribute {
  @Prop({ type: String, required: true, trim: true })
  key!: string;

  @Prop({ type: String, required: true, trim: true })
  value!: string;
}

const ProductAttributeSchema = SchemaFactory.createForClass(ProductAttribute);

@Schema({ _id: false })
export class ProductVariantAttribute {
  @Prop({ type: String, required: true, trim: true })
  key!: string;

  @Prop({ type: [String], default: [] })
  values!: string[];
}

const ProductVariantAttributeSchema = SchemaFactory.createForClass(
  ProductVariantAttribute,
);

@Schema({ _id: false })
export class ProductVariantPrice {
  @Prop({ type: String, required: true, trim: true })
  key!: string;

  @Prop({ type: String, required: true, trim: true })
  value!: string;

  @Prop({ type: Number, required: true, min: 0 })
  priceMinor!: number;
}

const ProductVariantPriceSchema =
  SchemaFactory.createForClass(ProductVariantPrice);

@Schema({ _id: false })
export class ProductCharacteristic {
  @Prop({ type: String, required: true, trim: true })
  key!: string;

  @Prop({ type: String, required: true, trim: true })
  value!: string;
}

const ProductCharacteristicSchema = SchemaFactory.createForClass(
  ProductCharacteristic,
);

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

  @Prop({ type: String, trim: true })
  sku?: string | null;

  @Prop({ type: Number, default: 0 })
  views!: number;

  @Prop({ type: Number, default: 0 })
  purchases!: number;

  @Prop({ type: Boolean, default: false })
  includesWarrantyCard!: boolean;

  @Prop({ type: Boolean, default: false })
  includesManual!: boolean;

  @Prop({ type: String, default: null })
  manualUrl?: string | null;

  /** Значения параметров категории: один вариант на параметр. */
  @Prop({ type: [ProductAttributeSchema], default: [] })
  attributes!: ProductAttribute[];

  /** Параметры, которые у этого товара переключаются на витрине. */
  @Prop({ type: [ProductVariantAttributeSchema], default: [] })
  variantAttributes!: ProductVariantAttribute[];

  /** Фиксированная цена для значения параметра (цена в копейках). */
  @Prop({ type: [ProductVariantPriceSchema], default: [] })
  variantPrices!: ProductVariantPrice[];

  /** Свободная таблица характеристик «ключ — значение». */
  @Prop({ type: [ProductCharacteristicSchema], default: [] })
  characteristics!: ProductCharacteristic[];
}

export const ProductSchema = SchemaFactory.createForClass(Product);
ProductSchema.index({ status: 1, createdAt: -1 });
ProductSchema.index({ sku: 1 }, { unique: true, sparse: true });
ProductSchema.index({ name: 'text', description: 'text' });
