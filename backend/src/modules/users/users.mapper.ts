import type { CompanyInfo, UserDocument } from './schemas/user.schema';

export interface UserResponse {
  id: string;
  role: string;
  login: string | null;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  middleName: string | null;
  phone: string | null;
  deliveryAddress: string | null;
  legalAddress?: string | null;
  company?: CompanyInfo | null;
  isActive: boolean;
  isDeleted?: boolean;
  emailVerifiedAt: Date | null;
  loyaltyMember: boolean;
  loyaltyCardNumber: string | null;
  loyaltyCardId: string | null;
  permissions: string[];
  personalDataConsent: boolean;
  personalDataConsentAt: Date | null;
  personalDataConsentPolicyVersion: string | null;
  lastLoginAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export function toUserResponse(user: UserDocument): UserResponse {
  return {
    id: user._id.toString(),
    role: user.role,
    login: user.login ?? null,
    email: user.email ?? null,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    middleName: user.middleName ?? null,
    phone: user.phone ?? null,
    deliveryAddress: user.deliveryAddress ?? null,
    legalAddress: user.legalAddress ?? null,
    company: user.company ?? null,
    isActive: user.isActive,
    isDeleted: user.isDeleted ?? false,
    emailVerifiedAt: user.emailVerifiedAt ?? null,
    loyaltyMember: user.loyaltyMember,
    loyaltyCardNumber: user.loyaltyCardNumber ?? null,
    loyaltyCardId: user.loyaltyCardId ? user.loyaltyCardId.toString() : null,
    permissions: user.permissions ?? [],
    personalDataConsent: user.personalDataConsent ?? false,
    personalDataConsentAt: user.personalDataConsentAt ?? null,
    personalDataConsentPolicyVersion:
      user.personalDataConsentPolicyVersion ?? null,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: (user as unknown as { createdAt?: Date }).createdAt,
    updatedAt: (user as unknown as { updatedAt?: Date }).updatedAt,
  };
}

export function displayName(user: {
  firstName?: string | null;
  lastName?: string | null;
  middleName?: string | null;
  email?: string | null;
}): string {
  const parts = [user.lastName, user.firstName, user.middleName].filter(
    Boolean,
  );
  return parts.length > 0 ? parts.join(' ') : (user.email ?? 'Клиент');
}
