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
