import type { Types } from 'mongoose';
import { fromMinor } from '../../common/utils/money.util';
import type { ProductDocument } from './schemas/product.schema';

interface PopulatedRef {
  _id: Types.ObjectId;
  name: string;
  slug: string;
}

function isPopulated(value: unknown): value is PopulatedRef {
  return typeof value === 'object' && value !== null && 'name' in value;
}

/** Цена со скидкой (в копейках), округление вниз до копейки. */
export function finalPriceMinor(
  product: {
    priceMinor: number;
    discountPercent?: number | null;
    loyaltyDiscountPercent?: number | null;
  },
  withLoyalty = false,
  /** Дополнительная скидка по карте лояльности клиента, %. */
  extraPercent = 0,
): number {
  const discount =
    (product.discountPercent ?? 0) +
    (withLoyalty ? (product.loyaltyDiscountPercent ?? 0) + extraPercent : 0);
  const capped = Math.min(Math.max(discount, 0), 100);
  return Math.max(0, Math.round((product.priceMinor * (100 - capped)) / 100));
}

export interface ProductResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  price: number;
  priceMinor: number;
  finalPrice: number;
  finalPriceMinor: number;
  discountPercent: number | null;
  loyaltyDiscountPercent: number | null;
  stock: number;
  status: string;
  isNew: boolean;
  isHit: boolean;
  isSale: boolean;
  sku: string | null;
  views: number;
  purchases: number;
  includesWarrantyCard: boolean;
  includesManual: boolean;
  manualUrl: string | null;
  attributes: { key: string; value: string }[];
  variantAttributes: { key: string; values: string[] }[];
  variantPrices: {
    key: string;
    value: string;
    price: number;
    priceMinor: number;
  }[];
  characteristics: { key: string; value: string }[];
  images: string[];
  categoryId: string | null;
  subcategoryId: string | null;
  category: { id: string; name: string; slug: string } | null;
  subcategory: { id: string; name: string; slug: string } | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export function toProductResponse(doc: ProductDocument): ProductResponse {
  const category = doc.category as unknown;
  const subcategory = doc.subcategory as unknown;
  const categoryId = isPopulated(category)
    ? category._id.toString()
    : ((category as Types.ObjectId | undefined)?.toString() ?? null);
  const subcategoryId = isPopulated(subcategory)
    ? subcategory._id.toString()
    : ((subcategory as Types.ObjectId | undefined)?.toString() ?? null);

  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? null,
    shortDescription: doc.shortDescription ?? null,
    price: fromMinor(doc.priceMinor),
    priceMinor: doc.priceMinor,
    finalPrice: fromMinor(finalPriceMinor(doc)),
    finalPriceMinor: finalPriceMinor(doc),
    discountPercent: doc.discountPercent ?? null,
    loyaltyDiscountPercent: doc.loyaltyDiscountPercent ?? null,
    stock: doc.stock,
    status: doc.status,
    isNew: doc.isNew ?? false,
    isHit: doc.isHit ?? false,
    isSale: doc.isSale ?? false,
    sku: doc.sku ?? null,
    views: doc.views ?? 0,
    purchases: doc.purchases ?? 0,
    includesWarrantyCard: doc.includesWarrantyCard ?? false,
    includesManual: doc.includesManual ?? false,
    manualUrl: doc.manualUrl ?? null,
    attributes: (doc.attributes ?? []).map((attribute) => ({
      key: attribute.key,
      value: attribute.value,
    })),
    variantAttributes: (doc.variantAttributes ?? []).map((attribute) => ({
      key: attribute.key,
      values: attribute.values ?? [],
    })),
    variantPrices: (doc.variantPrices ?? []).map((variant) => ({
      key: variant.key,
      value: variant.value,
      price: fromMinor(variant.priceMinor),
      priceMinor: variant.priceMinor,
    })),
    characteristics: (doc.characteristics ?? []).map((item) => ({
      key: item.key,
      value: item.value,
    })),
    images: doc.images ?? [],
    categoryId,
    subcategoryId,
    category: isPopulated(category)
      ? {
          id: category._id.toString(),
          name: category.name,
          slug: category.slug,
        }
      : null,
    subcategory: isPopulated(subcategory)
      ? {
          id: subcategory._id.toString(),
          name: subcategory.name,
          slug: subcategory.slug,
        }
      : null,
    createdAt: (doc as unknown as { createdAt?: Date }).createdAt,
    updatedAt: (doc as unknown as { updatedAt?: Date }).updatedAt,
  };
}
