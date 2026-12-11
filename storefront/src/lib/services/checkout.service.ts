import { api } from '../api/client';
import type {
  DeliveryMethodOption,
  OrderResponse,
  PaymentMethodOption,
} from '../api/types';

export interface CheckoutItem {
  productId: string;
  quantity: number;
  variant?: Array<{ label: string; value: string }>;
}

export interface CheckoutPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  items: CheckoutItem[];
  deliveryMethodId: string;
  paymentMethodId: string;
  deliveryAddress?: string;
  comment?: string;
  personalDataConsent: true;
  requisites?: Record<string, string>;
}

export interface CompanyLookup {
  found: boolean;
  requiresManual: boolean;
  source: string;
  inn: string;
  companyName?: string;
  kpp?: string;
  ogrn?: string;
  legalAddress?: string;
  message?: string;
}

export const checkoutService = {
  deliveryMethods: (): Promise<DeliveryMethodOption[]> =>
    api.get<DeliveryMethodOption[]>('/delivery-methods'),
  paymentMethods: (): Promise<PaymentMethodOption[]> =>
    api.get<PaymentMethodOption[]>('/payment-methods'),
  createOrder: (payload: CheckoutPayload): Promise<OrderResponse> =>
    api.post<OrderResponse>('/checkout/orders', payload),
  lookupCompany: (inn: string): Promise<CompanyLookup> =>
    api.get<CompanyLookup>('/checkout/company', { inn }),
};
