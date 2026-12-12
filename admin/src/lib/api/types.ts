export type Role = 'ADMIN' | 'STAFF' | 'CUSTOMER'

export interface AuthUser {
  id: string
  role: Role
  login: string | null
  email: string | null
  firstName: string | null
  lastName: string | null
  middleName: string | null
  phone: string | null
  permissions: string[]
  loyaltyMember: boolean
  loyaltyCardNumber: string | null
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: 'Bearer'
  expiresIn: string
  user: AuthUser
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
  pages: number
}

export interface ApiHealth {
  status: string
  db: string
  uptime: number
  timestamp: string
}

export interface SubcategoryNode {
  id: string
  name: string
  slug: string
  sortOrder: number
  productCount: number
}

export interface CategoryAttribute {
  key: string
  label: string
  values: string[]
  isMain: boolean
  isFilterable: boolean
  affectsPrice: boolean
  sortOrder: number
}

export interface CategoryNode {
  id: string
  name: string
  slug: string
  description: string | null
  previewImage: string | null
  sortOrder: number
  productCount: number
  attributes: CategoryAttribute[]
  subcategories: SubcategoryNode[]
}

export type ProductStatus = 'ACTIVE' | 'INACTIVE'

export interface ProductRef {
  id: string
  name: string
  slug: string
}

export interface Product {
  id: string
  name: string
  slug: string
  description: string | null
  shortDescription: string | null
  price: number
  priceMinor: number
  finalPrice: number
  finalPriceMinor: number
  discountPercent: number | null
  loyaltyDiscountPercent: number | null
  stock: number
  status: ProductStatus
  isNew: boolean
  isHit: boolean
  isSale: boolean
  sku: string | null
  views: number
  purchases: number
  includesWarrantyCard: boolean
  includesManual: boolean
  manualUrl: string | null
  attributes: { key: string; value: string }[]
  variantAttributes: { key: string; values: string[] }[]
  variantPrices: { key: string; value: string; price: number; priceMinor: number }[]
  characteristics: { key: string; value: string }[]
  images: string[]
  categoryId: string | null
  subcategoryId: string | null
  category: ProductRef | null
  subcategory: ProductRef | null
  createdAt?: string
  updatedAt?: string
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

export interface LegalDocumentListItem {
  id: string
  title: string
  slug: string
  isVisible: boolean
  sortOrder: number
  version: number
  isConsentDocument: boolean
  createdAt?: string
  updatedAt?: string
}

export interface LegalDocument extends LegalDocumentListItem {
  content: string
}

export type PromotionStatus = 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'DISABLED'
export type PromotionTargetType = 'CATEGORY' | 'SUBCATEGORY' | 'PRODUCT'

export interface PromotionTarget {
  type: PromotionTargetType
  refId: string
}

export interface Promotion {
  id: string
  name: string
  text: string
  startsAt: string
  endsAt: string
  isActive: boolean
  status: PromotionStatus
  targets: PromotionTarget[]
  imageUrl: string | null
  createdAt?: string
  updatedAt?: string
}

export type OrderStatus = 'PLACED' | 'ACCEPTED' | 'ASSEMBLED' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED'
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED'

export interface OrderItemView {
  productId: string | null
  name: string
  price: number
  quantity: number
  total: number
  variant?: Array<{ label: string; value: string }>
}

export interface OrderCustomer {
  id: string
  name: string
  email: string | null
  phone: string | null
}

export interface Order {
  id: string
  number: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  items: OrderItemView[]
  subtotal: number
  discount: number
  deliveryCost: number
  total: number
  deliveryIsPickup: boolean
  deliveryAddress: string | null
  deliveryMethodName: string | null
  paymentMethodName: string | null
  contactName: string | null
  contactEmail: string | null
  contactPhone: string | null
  isGuestOrder: boolean
  requisites: Record<string, string> | null
  comment: string | null
  customerId: string
  customer: OrderCustomer | null
  paymentMethod: { id: string; name: string } | null
  deliveryMethod: { id: string; name: string } | null
  statusHistory: { status: string; changedAt: string }[]
  paymentStatusHistory: { status: string; changedAt: string }[]
  paidAt: string | null
  personalDataConsent: boolean
  personalDataConsentAt: string | null
  personalDataConsentPolicyVersion: string | null
  createdAt?: string
  updatedAt?: string
}

export interface DeliveryMethod {
  id: string
  name: string
  isActive: boolean
  isPickup: boolean
  price: number
  sortOrder: number
}

export interface PaymentMethod {
  id: string
  name: string
  isActive: boolean
  sortOrder: number
  requiresRequisites?: boolean
}

export interface StaffUser {
  id: string
  role: 'ADMIN' | 'STAFF' | 'CUSTOMER'
  login: string | null
  email: string | null
  firstName: string | null
  lastName: string | null
  middleName: string | null
  phone: string | null
  deliveryAddress: string | null
  isActive: boolean
  emailVerifiedAt: string | null
  loyaltyMember: boolean
  loyaltyCardNumber: string | null
  loyaltyCardId: string | null
  permissions: string[]
  lastLoginAt: string | null
  createdAt?: string
}

export interface PermissionItem {
  code: string
  label: string
}

export interface PermissionGroup {
  key: string
  label: string
  permissions: PermissionItem[]
}

export interface AuditLogItem {
  id: string
  userId: string | null
  userRole: string | null
  category: string
  action: string
  entity: string | null
  entityId: string | null
  meta: Record<string, unknown> | null
  ip: string | null
  userAgent: string | null
  createdAt: string
  expiresAt: string
}

export interface LoyaltyCard {
  id: string
  name: string
  discountPercent: number
  isActive: boolean
  sortOrder: number
}

export type BannerButtonStyle = 'primary' | 'secondary' | 'outline'

export interface BannerButton {
  label: string
  href: string
  style: BannerButtonStyle
}

export interface BannerSlide {
  id: string
  title: string
  subtitle: string
  imageUrl: string
  imageAlt: string
  textColor: string
  badgeText: string
  badgeTextColor: string
  badgeBackgroundColor: string
  badgeBorderColor: string
  buttons: BannerButton[]
  isActive: boolean
  sortOrder: number
}

export interface FaqItem {
  id: string
  question: string
  answer: string
  isActive: boolean
  sortOrder: number
}

export type SocialIcon = 'vk' | 'telegram' | 'whatsapp' | 'max' | 'youtube' | 'avito'

export interface ContactItem {
  label: string
  value: string
}

export interface AddressItem {
  label: string
  lines: string[]
}

export interface SocialItem {
  icon: SocialIcon
  url: string
}

export interface SiteSettings {
  phones: ContactItem[]
  emails: ContactItem[]
  addresses: AddressItem[]
  schedule: ContactItem[]
  socials: SocialItem[]
  mapAddress: string
}

export interface DeliveryOption {
  name: string
  time: string
  cost: number
  note: string
}

export interface PickupPoint {
  name: string
  address: string
  phone: string
  schedule: string
}

export interface DeliveryRegion {
  id: string
  name: string
  slug: string
  isActive: boolean
  sortOrder: number
  options: DeliveryOption[]
  pickupPoints: PickupPoint[]
}

export interface ContactRequest {
  id: string
  name: string
  phone: string
  email: string
  message: string
  source: 'CALLBACK' | 'PRICE_MATCH' | 'DELIVERY_CONSULT' | 'CONTACT'
  sourcePage: string
  status: 'NEW' | 'IN_PROGRESS' | 'DONE' | 'READ'
  comment: string
  statusHistory: { status: string; comment: string; changedAt: string | null }[]
  createdAt: string
  readAt: string | null
}
