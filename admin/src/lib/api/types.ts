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

export interface CategoryNode {
  id: string
  name: string
  slug: string
  description: string | null
  sortOrder: number
  productCount: number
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
  createdAt?: string
  updatedAt?: string
}
