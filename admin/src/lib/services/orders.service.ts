import { api } from '../api/client';
import type {
  DeliveryMethod,
  Order,
  OrderStatus,
  Paginated,
  PaymentMethod,
  PaymentStatus,
} from '../api/types';

export interface OrdersQuery {
  page?: number;
  limit?: number;
  status?: OrderStatus | '';
  paymentStatus?: PaymentStatus | '';
  search?: string;
  customerId?: string;
}

export interface DeliveryMethodPayload {
  name: string;
  isActive?: boolean;
  isPickup?: boolean;
  price?: number;
  sortOrder?: number;
}

export interface PaymentMethodPayload {
  name: string;
  isActive?: boolean;
  sortOrder?: number;
  requiresRequisites?: boolean;
}

export const ordersService = {
  orders: (query: OrdersQuery): Promise<Paginated<Order>> =>
    api.get<Paginated<Order>>('/orders', {
      query: {
        page: query.page,
        limit: query.limit,
        status: query.status || undefined,
        paymentStatus: query.paymentStatus || undefined,
        search: query.search || undefined,
        customerId: query.customerId,
      },
    }),

  order: (id: string): Promise<Order> => api.get<Order>(`/orders/${id}`),

  updateStatus: (id: string, status: OrderStatus): Promise<Order> =>
    api.patch<Order>(`/orders/${id}/status`, { status }),

  updatePaymentStatus: (id: string, paymentStatus: PaymentStatus): Promise<Order> =>
    api.patch<Order>(`/orders/${id}/payment-status`, { paymentStatus }),

  deliveryMethods: (): Promise<DeliveryMethod[]> =>
    api.get<DeliveryMethod[]>('/delivery-methods/all'),

  createDeliveryMethod: (payload: DeliveryMethodPayload): Promise<DeliveryMethod> =>
    api.post<DeliveryMethod>('/delivery-methods', payload),

  updateDeliveryMethod: (
    id: string,
    payload: Partial<DeliveryMethodPayload>,
  ): Promise<DeliveryMethod> => api.patch<DeliveryMethod>(`/delivery-methods/${id}`, payload),

  deleteDeliveryMethod: (id: string): Promise<void> =>
    api.delete<void>(`/delivery-methods/${id}`),

  paymentMethods: (): Promise<PaymentMethod[]> =>
    api.get<PaymentMethod[]>('/payment-methods/all'),

  createPaymentMethod: (payload: PaymentMethodPayload): Promise<PaymentMethod> =>
    api.post<PaymentMethod>('/payment-methods', payload),

  updatePaymentMethod: (
    id: string,
    payload: Partial<PaymentMethodPayload>,
  ): Promise<PaymentMethod> => api.patch<PaymentMethod>(`/payment-methods/${id}`, payload),

  deletePaymentMethod: (id: string): Promise<void> => api.delete<void>(`/payment-methods/${id}`),
};
