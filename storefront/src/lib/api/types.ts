export interface CategoryAttribute {
  key: string;
  label: string;
  values: string[];
  isMain: boolean;
  isFilterable: boolean;
  affectsPrice: boolean;
  sortOrder: number;
}

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  previewImage: string | null;
  productCount: number;
  sortOrder: number;
  attributes: CategoryAttribute[];
  subcategories: Array<{ id: string; name: string; slug: string }>;
}

export interface Product {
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
  status: 'ACTIVE' | 'HIDDEN';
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
  variantPrices: { key: string; value: string; price: number; priceMinor: number }[];
  characteristics: { key: string; value: string }[];
  images: string[];
  categoryId: string | null;
  subcategoryId: string | null;
  category: { id: string; name: string; slug: string } | null;
  subcategory: { id: string; name: string; slug: string } | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface BannerButton {
  label: string;
  href: string;
  style: 'primary' | 'secondary' | 'outline';
}

export interface BannerSlide {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
  textColor: string;
  badgeText: string;
  badgeTextColor: string;
  badgeBackgroundColor: string;
  badgeBorderColor: string;
  buttons: BannerButton[];
  isActive: boolean;
  sortOrder: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  isActive: boolean;
  sortOrder: number;
}

export type SocialIcon = 'vk' | 'telegram' | 'whatsapp' | 'max' | 'youtube' | 'avito';

export interface ContactItem {
  label: string;
  value: string;
}

export interface SiteSettings {
  phones: ContactItem[];
  emails: ContactItem[];
  addresses: Array<{ label: string; lines: string[] }>;
  schedule: ContactItem[];
  socials: Array<{ icon: SocialIcon; url: string }>;
  mapAddress: string;
}

export interface DeliveryOption {
  name: string;
  time: string;
  cost: number;
  note: string;
}

export interface PickupPoint {
  name: string;
  address: string;
  phone: string;
  schedule: string;
}

export interface DeliveryRegion {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
  options: DeliveryOption[];
  pickupPoints: PickupPoint[];
}

export interface LegalDocumentListItem {
  id: string;
  title: string;
  slug: string;
  isVisible: boolean;
  sortOrder: number;
  version: number;
  isConsentDocument: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LegalDocument extends LegalDocumentListItem {
  content: string;
}

export interface Promotion {
  id: string;
  name: string;
  text: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  status: string;
  imageUrl: string | null;
  targets: Array<{ type: string; refId: string }>;
}

export interface DeliveryMethodOption {
  id: string;
  name: string;
  isPickup: boolean;
  price: number;
}

export interface PaymentMethodOption {
  id: string;
  name: string;
  requiresRequisites: boolean;
}

export interface OrderItemResponse {
  productId: string | null;
  name: string;
  price: number;
  quantity: number;
  total: number;
  variant: Array<{ label: string; value: string }>;
}

export interface OrderResponse {
  id: string;
  number: string;
  status: string;
  paymentStatus: string;
  items: OrderItemResponse[];
  subtotal: number;
  discount: number;
  deliveryCost: number;
  total: number;
  deliveryIsPickup: boolean;
  deliveryAddress: string | null;
  deliveryMethodName: string | null;
  paymentMethodName: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  requisites: Record<string, string> | null;
  statusHistory: Array<{ status: string; changedAt: string }>;
  paymentStatusHistory: Array<{ status: string; changedAt: string }>;
  paidAt: string | null;
  createdAt?: string;
}

export interface AccountProfile {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  middleName: string | null;
  phone: string | null;
  deliveryAddress: string | null;
  legalAddress: string | null;
  company: Record<string, string> | null;
}

export interface ArticleProductRef {
  id: string
  name: string
  slug: string
  price: number
  image: string | null
}

export interface Article {
  id: string
  title: string
  slug: string
  content: string
  shortDescription: string | null
  coverUrl: string | null
  previewImageUrl: string | null
  isPublished: boolean
  recommendedProducts: ArticleProductRef[]
  createdAt?: string
  updatedAt?: string
}
