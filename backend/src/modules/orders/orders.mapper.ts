import type { Types } from 'mongoose';
import { fromMinor } from '../../common/utils/money.util';
import type { OrderDocument } from './schemas/order.schema';

interface PopulatedUser {
  _id: Types.ObjectId;
  email?: string;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
}

interface PopulatedNamed {
  _id: Types.ObjectId;
  name: string;
}

const isPopulated = (
  value: unknown,
): value is { _id: Types.ObjectId } & Record<string, unknown> =>
  typeof value === 'object' && value !== null && '_id' in value;

function populatedUser(value: unknown): PopulatedUser | null {
  if (!isPopulated(value)) return null;
  return value;
}

function populatedNamed(value: unknown): PopulatedNamed | null {
  if (!isPopulated(value)) return null;
  const named = value as unknown as { _id: Types.ObjectId; name?: string };
  return named.name ? (named as unknown as PopulatedNamed) : null;
}

export interface OrderResponse {
  id: string;
  number: string;
  status: string;
  paymentStatus: string;
  items: {
    productId: string | null;
    name: string;
    price: number;
    quantity: number;
    total: number;
  }[];
  subtotal: number;
  discount: number;
  deliveryCost: number;
  total: number;
  deliveryIsPickup: boolean;
  deliveryAddress: string | null;
  personalDataConsent: boolean;
  personalDataConsentAt: Date | null;
  personalDataConsentPolicyVersion: string | null;
  comment: string | null;
  customerId: string;
  customer: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
  } | null;
  paymentMethod: { id: string; name: string } | null;
  deliveryMethod: { id: string; name: string } | null;
  statusHistory: { status: string; changedAt: Date }[];
  createdAt?: Date;
  updatedAt?: Date;
}

export function toOrderResponse(order: OrderDocument): OrderResponse {
  const customer = populatedUser(order.customer);
  const paymentMethod = populatedNamed(order.paymentMethod);
  const deliveryMethod = populatedNamed(order.deliveryMethod);

  const customerName = customer
    ? [customer.lastName, customer.firstName, customer.middleName]
        .filter(Boolean)
        .join(' ') ||
      (customer.email ?? 'Клиент')
    : null;

  return {
    id: order._id.toString(),
    number: order.number,
    status: order.status,
    paymentStatus: order.paymentStatus,
    items: (order.items ?? []).map((item) => ({
      productId: item.product ? item.product.toString() : null,
      name: item.name,
      price: fromMinor(item.priceMinor),
      quantity: item.quantity,
      total: fromMinor(item.totalMinor),
    })),
    subtotal: fromMinor(order.subtotalMinor),
    discount: fromMinor(order.discountMinor),
    deliveryCost: fromMinor(order.deliveryCostMinor),
    total: fromMinor(order.totalMinor),
    deliveryIsPickup: order.deliveryIsPickup,
    deliveryAddress: order.deliveryAddress ?? null,
    personalDataConsent: order.personalDataConsent ?? false,
    personalDataConsentAt: order.personalDataConsentAt ?? null,
    personalDataConsentPolicyVersion:
      order.personalDataConsentPolicyVersion ?? null,
    comment: order.comment ?? null,
    customerId: customer ? customer._id.toString() : order.customer.toString(),
    customer: customer
      ? {
          id: customer._id.toString(),
          name: customerName ?? 'Клиент',
          email: customer.email ?? null,
          phone: customer.phone ?? null,
        }
      : null,
    paymentMethod: paymentMethod
      ? { id: paymentMethod._id.toString(), name: paymentMethod.name }
      : null,
    deliveryMethod: deliveryMethod
      ? { id: deliveryMethod._id.toString(), name: deliveryMethod.name }
      : null,
    statusHistory: (order.statusHistory ?? []).map((entry) => ({
      status: entry.status,
      changedAt: entry.changedAt,
    })),
    createdAt: (order as unknown as { createdAt?: Date }).createdAt,
    updatedAt: (order as unknown as { updatedAt?: Date }).updatedAt,
  };
}
