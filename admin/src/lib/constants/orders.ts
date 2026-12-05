import type { OrderStatus, PaymentStatus } from '../api/types';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PLACED: 'Оформлен',
  ACCEPTED: 'Принят',
  ASSEMBLED: 'Собран',
  SHIPPED: 'В доставке',
  COMPLETED: 'Выполнен',
  CANCELLED: 'Отменён',
};

export const ORDER_STATUS_TONES: Record<OrderStatus, BadgeTone> = {
  PLACED: 'info',
  ACCEPTED: 'info',
  ASSEMBLED: 'warning',
  SHIPPED: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'danger',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Ожидает',
  PAID: 'Оплачен',
  FAILED: 'Ошибка',
  REFUNDED: 'Возврат',
};

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, BadgeTone> = {
  PENDING: 'neutral',
  PAID: 'success',
  FAILED: 'danger',
  REFUNDED: 'warning',
};

/** Допустимые переходы — зеркало серверной машины статусов. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['ASSEMBLED', 'CANCELLED'],
  ASSEMBLED: ['SHIPPED', 'COMPLETED', 'CANCELLED'],
  SHIPPED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: ['PAID', 'FAILED'],
  PAID: ['REFUNDED'],
  FAILED: ['PENDING'],
  REFUNDED: [],
};
