import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import {
  Connection,
  FilterQuery,
  isValidObjectId,
  Model,
  Types,
} from 'mongoose';
import { randomInt, randomUUID } from 'crypto';
import {
  paginate,
  offsetOf,
  type PaginatedResult,
} from '../../common/dto/pagination.dto';
import { finalPriceMinor } from '../catalog/catalog.mapper';
import { hashPassword } from '../../common/utils/password.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import { AuditService } from '../audit/audit.service';
import { ProductsService } from '../catalog/products.service';
import { PRODUCT_STATUSES } from '../catalog/schemas/product.schema';
import { MailService } from '../../infra/mail/mail.service';
import { AppConfigService } from '../../config/app-config.service';
import { AUDIT_CATEGORIES } from '../audit/schemas/audit-log.schema';
import { LegalService } from '../legal/legal.service';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { CodesService } from '../auth/codes.service';
import { TokenService } from '../auth/token.service';
import { CODE_PURPOSES } from '../auth/schemas/verification-code.schema';
import { toUserResponse } from '../users/users.mapper';
import { User, type UserDocument } from '../users/schemas/user.schema';
import { MethodsService } from './methods.service';
import { toOrderResponse, type OrderResponse } from './orders.mapper';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  Order,
  type OrderDocument,
  type OrderStatus,
  type PaymentStatus,
} from './schemas/order.schema';
import type {
  CreateGuestOrderDto,
  CreateOrderDto,
  QueryOrdersDto,
  UpdateOrderStatusDto,
} from './dto/orders.dto';

const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  PLACED: [ORDER_STATUSES.ACCEPTED, ORDER_STATUSES.CANCELLED],
  ACCEPTED: [ORDER_STATUSES.ASSEMBLED, ORDER_STATUSES.CANCELLED],
  ASSEMBLED: [
    ORDER_STATUSES.SHIPPED,
    ORDER_STATUSES.COMPLETED,
    ORDER_STATUSES.CANCELLED,
  ],
  SHIPPED: [ORDER_STATUSES.COMPLETED],
  COMPLETED: [],
  CANCELLED: [],
};

const PAYMENT_FLOW: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: [PAYMENT_STATUSES.PAID, PAYMENT_STATUSES.FAILED],
  PAID: [PAYMENT_STATUSES.REFUNDED],
  FAILED: [PAYMENT_STATUSES.PENDING],
  REFUNDED: [],
};

const POPULATE = [
  { path: 'customer', select: 'email firstName lastName middleName phone' },
  { path: 'paymentMethod', select: 'name' },
  { path: 'deliveryMethod', select: 'name isPickup' },
];

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class OrdersService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly products: ProductsService,
    private readonly methods: MethodsService,
    private readonly mail: MailService,
    private readonly audit: AuditService,
    private readonly config: AppConfigService,
    private readonly legal: LegalService,
    private readonly loyalty: LoyaltyService,
    private readonly codes: CodesService,
    private readonly tokens: TokenService,
  ) {}

  /**
   * Гостевой заказ: пользователь вводит контакты, профиль создаётся/находится
   * автоматически по email/телефону. Автовход не выполняется — доступ к кабинету
   * только по коду на почту.
   */
  async createGuest(
    dto: CreateGuestOrderDto,
    meta: RequestMeta,
  ): Promise<OrderResponse> {
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone.trim();
    const passwordHash = await hashPassword(randomUUID());
    // Гостевой профиль нужен только как владелец заказа до подтверждения почты.
    // Реальные контакты храним в снимке заказа, а не в этом профиле.
    const guest = await this.userModel.create({
      role: 'CUSTOMER',
      email: `guest-${randomUUID()}@guest.local`,
      passwordHash,
      isActive: false,
      emailVerifiedAt: null,
      loyaltyMember: false,
      personalDataConsent: dto.personalDataConsent,
      personalDataConsentAt: new Date(),
    });

    const actor: AuthenticatedUser = {
      id: guest._id.toString(),
      role: guest.role,
    };
    return this.create(dto, actor, meta, true, {
      name: `${dto.firstName.trim()} ${dto.lastName.trim()}`.trim(),
      email,
      phone,
    });
  }

  private async findOrderForClaim(number: string): Promise<OrderDocument> {
    const order = await this.orderModel
      .findOne({ number: number.trim() })
      .populate(POPULATE)
      .exec();
    if (!order) throw new NotFoundException('Заказ не найден');
    if (!order.isGuestOrder || !order.contactEmail) {
      throw new BadRequestException('Заказ уже привязан к аккаунту');
    }
    return order;
  }

  async requestClaim(
    number: string,
    meta: RequestMeta,
  ): Promise<{ message: string }> {
    const order = await this.findOrderForClaim(number);
    await this.codes.issueEmailCode(
      order.contactEmail!,
      CODE_PURPOSES.ORDER_CLAIM,
    );
    return { message: 'Код подтверждения отправлен на почту заказа' };
  }

  async claimOrder(
    number: string,
    code: string,
    meta: RequestMeta,
  ): Promise<{ tokens: unknown; user: unknown; order: OrderResponse }> {
    const order = await this.findOrderForClaim(number);
    const email = order.contactEmail!;
    await this.codes.verifyEmailCode(email, CODE_PURPOSES.ORDER_CLAIM, code);

    let customer = await this.userModel.findOne({ email }).exec();
    const isNew = !customer;
    if (!customer) {
      customer = await this.userModel.create({
        role: 'CUSTOMER',
        email,
        phone: order.contactPhone ?? null,
        firstName: order.contactName?.split(' ')[0] ?? '',
        passwordHash: await hashPassword(randomUUID()),
        isActive: true,
        emailVerifiedAt: new Date(),
        personalDataConsent: order.personalDataConsent,
        personalDataConsentAt: order.personalDataConsentAt ?? new Date(),
        deliveryAddress: order.deliveryAddress ?? null,
      });
    } else {
      if (!customer.isActive) customer.isActive = true;
      if (!customer.emailVerifiedAt) customer.emailVerifiedAt = new Date();
      if (!customer.phone && order.contactPhone)
        customer.phone = order.contactPhone;
      await customer.save();
    }

    const guestId = order.customer;
    order.customer = customer._id;
    order.isGuestOrder = false;
    await order.save();
    await order.populate(POPULATE);

    // Гостевой профиль больше не нужен и не содержит реальных ПДн.
    if (guestId && guestId.toString() !== customer._id.toString()) {
      await this.userModel
        .updateOne(
          { _id: guestId },
          {
            $set: {
              isActive: false,
              isDeleted: true,
              deletedAt: new Date(),
              email: undefined,
              phone: null,
            },
          },
        )
        .exec();
    }

    const tokens = await this.tokens.issuePair(
      customer._id.toString(),
      customer.role,
      meta,
    );
    return {
      tokens,
      user: toUserResponse(customer),
      order: toOrderResponse(order),
    };
  }

  async create(
    dto: CreateOrderDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
    guest = false,
    contact?: { name: string; email: string; phone: string },
  ): Promise<OrderResponse> {
    const customer = await this.userModel.findById(actor.id).exec();
    if (!customer) throw new BadRequestException('Клиент не найден');

    const delivery = await this.methods.getDelivery(dto.deliveryMethodId, true);
    const payment = await this.methods.getPayment(dto.paymentMethodId, true);

    if (payment.requiresRequisites && !dto.requisites?.companyName?.trim()) {
      throw new BadRequestException(
        'Для оплаты по реквизитам укажите данные компании и ИНН',
      );
    }

    const address =
      dto.deliveryAddress?.trim() || customer.deliveryAddress?.trim() || null;
    if (!delivery.isPickup && !address) {
      throw new BadRequestException('Укажите адрес доставки');
    }

    // Скидка по карте лояльности клиента (если карта выдана и активна).
    let cardDiscountPercent = 0;
    if (customer.loyaltyMember && customer.loyaltyCardId) {
      const card = await this.loyalty
        .getById(customer.loyaltyCardId.toString())
        .catch(() => null);
      if (card?.isActive) cardDiscountPercent = card.discountPercent;
    }

    const merged = new Map<string, number>();
    for (const item of dto.items) {
      merged.set(
        item.productId,
        (merged.get(item.productId) ?? 0) + item.quantity,
      );
    }

    const orderItems: {
      product: Types.ObjectId;
      name: string;
      priceMinor: number;
      quantity: number;
      totalMinor: number;
      variant: { label: string; value: string }[];
    }[] = [];
    let subtotalMinor = 0;
    let discountMinor = 0;

    for (const [productId, quantity] of merged) {
      const product = await this.products.findRawById(productId);
      if (product.status !== PRODUCT_STATUSES.ACTIVE) {
        throw new BadRequestException(
          `Товар «${product.name}» недоступен к заказу`,
        );
      }
      if (product.stock < quantity) {
        throw new ConflictException(
          `Недостаточно товара «${product.name}» на складе`,
        );
      }

      const unitMinor = finalPriceMinor(
        product,
        customer.loyaltyMember,
        cardDiscountPercent,
      );
      const baseMinor = product.priceMinor * quantity;
      subtotalMinor += baseMinor;
      discountMinor += baseMinor - unitMinor * quantity;

      const source = dto.items.find((item) => item.productId === productId);
      orderItems.push({
        product: product._id,
        name: product.name,
        priceMinor: unitMinor,
        quantity,
        totalMinor: unitMinor * quantity,
        variant: (source?.variant ?? []).map((variant) => ({
          label: variant.label,
          value: variant.value,
        })),
      });
    }

    const deliveryCostMinor = delivery.isPickup ? 0 : delivery.priceMinor;
    const totalMinor = subtotalMinor - discountMinor + deliveryCostMinor;

    const consentDocument = await this.legal.getConsentDocument();
    const policyVersion = consentDocument
      ? String(consentDocument.version)
      : this.config.audit.policyVersion;

    // Резерв склада и создание заказа — одна транзакция: либо всё, либо ничего.
    // Требуется replica set (Atlas подходит; одиночный mongod — нет).
    const session = await this.connection.startSession();
    let createdOrder: OrderDocument;

    try {
      createdOrder = await session.withTransaction(async () => {
        await this.products.reserveStock(
          orderItems.map((item) => ({
            productId: item.product.toString(),
            quantity: item.quantity,
          })),
          session,
        );

        const [created] = await this.orderModel.create(
          [
            {
              number: await this.generateNumber(),
              customer: customer._id,
              contactName:
                contact?.name ||
                [customer.lastName, customer.firstName]
                  .filter(Boolean)
                  .join(' ') ||
                customer.email ||
                'Клиент',
              contactEmail: contact?.email ?? customer.email ?? null,
              contactPhone: contact?.phone ?? customer.phone ?? null,
              isGuestOrder: guest,
              items: orderItems,
              subtotalMinor,
              discountMinor,
              deliveryCostMinor,
              totalMinor,
              paymentMethod: payment._id,
              deliveryMethod: delivery._id,
              paymentMethodName: payment.name,
              deliveryMethodName: delivery.name,
              requisites: dto.requisites ?? null,
              deliveryIsPickup: delivery.isPickup,
              deliveryAddress: delivery.isPickup ? null : address,
              comment: dto.comment ?? null,
              personalDataConsent: dto.personalDataConsent,
              personalDataConsentAt: new Date(),
              personalDataConsentPolicyVersion: policyVersion,
              status: ORDER_STATUSES.PLACED,
              paymentStatus: PAYMENT_STATUSES.PENDING,
              statusHistory: [
                {
                  status: ORDER_STATUSES.PLACED,
                  changedAt: new Date(),
                  changedBy: customer._id,
                },
              ],
              paymentStatusHistory: [
                {
                  status: PAYMENT_STATUSES.PENDING,
                  changedAt: new Date(),
                  changedBy: customer._id,
                },
              ],
            },
          ],
          { session },
        );

        if (dto.requisites) {
          customer.company = {
            name: dto.requisites.companyName,
            inn: dto.requisites.inn,
            kpp: dto.requisites.kpp ?? '',
            ogrn: dto.requisites.ogrn ?? '',
            legalAddress:
              dto.requisites.legalAddress ?? customer.legalAddress ?? '',
            bankName: dto.requisites.bankName ?? '',
            bik: dto.requisites.bik ?? '',
            account: dto.requisites.account ?? '',
          };
          customer.legalAddress =
            dto.requisites.legalAddress ?? customer.legalAddress ?? null;
          await customer.save({ session });
        }

        await this.products.incrementPurchases(
          orderItems.map((item) => ({
            productId: item.product.toString(),
            quantity: item.quantity,
          })),
          session,
        );

        return created;
      });
    } finally {
      await session.endSession();
    }

    await createdOrder.populate(POPULATE);

    const emailData = {
      number: createdOrder.number,
      customerName:
        contact?.name ||
        [customer.lastName, customer.firstName].filter(Boolean).join(' ') ||
        'Клиент',
      customerEmail: contact?.email ?? customer.email ?? undefined,
      customerPhone: contact?.phone ?? customer.phone ?? undefined,
      items: orderItems.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        totalMinor: item.totalMinor,
      })),
      totalMinor,
      deliveryMethod: delivery.name,
      paymentMethod: payment.name,
      address: delivery.isPickup ? null : address,
    };

    // Письма и журнал — после коммита, чтобы не держать транзакцию открытой.
    await this.audit.record({
      actor: { id: customer._id.toString(), role: customer.role },
      action: 'consent.personal_data.granted',
      category: AUDIT_CATEGORIES.CONSENT,
      entity: 'order',
      entityId: createdOrder._id.toString(),
      meta: {
        granted: true,
        policyVersion,
        policySlug: consentDocument?.slug ?? null,
        source: 'order',
        orderNumber: createdOrder.number,
      },
      ...meta,
    });

    const recipientEmail = contact?.email ?? customer.email;
    if (recipientEmail) {
      await this.mail.sendOrderToCustomer(recipientEmail, emailData);
    }
    await this.mail.sendOrderToOwner(emailData);

    await this.audit.record({
      actor: { id: customer._id.toString(), role: customer.role },
      action: 'order.create',
      category: AUDIT_CATEGORIES.SECURITY,
      entity: 'order',
      entityId: createdOrder._id.toString(),
      meta: {
        number: createdOrder.number,
        totalMinor,
        personalDataConsent: dto.personalDataConsent,
        policyVersion,
        policySlug: consentDocument?.slug ?? null,
      },
      ...meta,
    });

    return toOrderResponse(createdOrder);
  }

  async listMine(
    customerId: string,
    query: QueryOrdersDto,
  ): Promise<PaginatedResult<OrderResponse>> {
    return this.list({ ...query, customer: customerId });
  }

  async listAll(
    query: QueryOrdersDto,
  ): Promise<PaginatedResult<OrderResponse>> {
    return this.list(query);
  }

  private async list(
    query: QueryOrdersDto & { customer?: string },
  ): Promise<PaginatedResult<OrderResponse>> {
    const filter: FilterQuery<OrderDocument> = {};
    if (query.customer) filter.customer = new Types.ObjectId(query.customer);
    if (query.customerId)
      filter.customer = new Types.ObjectId(query.customerId);
    if (query.status) filter.status = query.status;
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;

    if (query.search?.trim()) {
      const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
      const customers = await this.userModel
        .find({
          $or: [
            { email: rx },
            { phone: rx },
            { firstName: rx },
            { lastName: rx },
          ],
        })
        .select('_id')
        .limit(100)
        .exec();
      filter.$or = [
        { number: rx },
        { customer: { $in: customers.map((user) => user._id) } },
      ];
    }

    const [orders, total] = await Promise.all([
      this.orderModel
        .find(filter)
        .populate(POPULATE)
        .sort({ createdAt: -1 })
        .skip(offsetOf(query))
        .limit(query.limit)
        .exec(),
      this.orderModel.countDocuments(filter).exec(),
    ]);

    return paginate(
      orders.map(toOrderResponse),
      total,
      query.page,
      query.limit,
    );
  }

  async getForCustomer(id: string, customerId: string): Promise<OrderResponse> {
    const order = await this.getDocument(id);
    if (order.customer.toString() !== customerId) {
      throw new NotFoundException('Заказ не найден');
    }
    return toOrderResponse(order);
  }

  async getById(id: string): Promise<OrderResponse> {
    return toOrderResponse(await this.getDocument(id));
  }

  async updateStatus(
    id: string,
    dto: UpdateOrderStatusDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<OrderResponse> {
    const order = await this.getDocument(id);
    const next = dto.status;
    const previousStatus = order.status;
    const allowed = STATUS_FLOW[order.status] ?? [];
    if (!allowed.includes(next)) {
      throw new BadRequestException(
        `Нельзя перевести заказ из «${order.status}» в «${next}»`,
      );
    }
    if (next === ORDER_STATUSES.SHIPPED && order.deliveryIsPickup) {
      throw new BadRequestException(
        'Заказ оформлен как самовывоз — доставка недоступна',
      );
    }
    if (
      next === ORDER_STATUSES.COMPLETED &&
      !order.deliveryIsPickup &&
      previousStatus !== ORDER_STATUSES.SHIPPED
    ) {
      throw new BadRequestException(
        'Заказ с доставкой можно завершить только после передачи в доставку',
      );
    }

    if (next === ORDER_STATUSES.CANCELLED) {
      const items = (order.items ?? [])
        .filter((item) => item.product)
        .map((item) => ({
          productId: item.product!.toString(),
          quantity: item.quantity,
        }));
      await this.products.releaseStock(items);
    }

    order.status = next;
    order.statusHistory.push({
      status: next,
      changedAt: new Date(),
      changedBy: new Types.ObjectId(actor.id),
    });
    await order.save();
    await order.populate(POPULATE);

    await this.audit.record({
      actor,
      action: 'order.status.update',
      entity: 'order',
      entityId: id,
      meta: { from: previousStatus, to: next },
      ...meta,
    });

    return toOrderResponse(order);
  }

  async updatePaymentStatus(
    id: string,
    paymentStatus: PaymentStatus,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<OrderResponse> {
    const order = await this.getDocument(id);
    const previous = order.paymentStatus;
    const allowed = PAYMENT_FLOW[previous] ?? [];
    if (!allowed.includes(paymentStatus)) {
      throw new BadRequestException(
        `Нельзя сменить статус оплаты с «${previous}» на «${paymentStatus}»`,
      );
    }
    order.paymentStatus = paymentStatus;
    if (paymentStatus === PAYMENT_STATUSES.PAID) order.paidAt = new Date();
    order.paymentStatusHistory.push({
      status: paymentStatus,
      changedAt: new Date(),
      changedBy: new Types.ObjectId(actor.id),
    });
    await order.save();
    await order.populate(POPULATE);

    await this.audit.record({
      actor,
      action: 'order.payment.update',
      entity: 'order',
      entityId: id,
      meta: { from: previous, to: paymentStatus },
      ...meta,
    });
    return toOrderResponse(order);
  }

  async getDocument(id: string): Promise<OrderDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Заказ не найден');
    const order = await this.orderModel.findById(id).populate(POPULATE).exec();
    if (!order) throw new NotFoundException('Заказ не найден');
    return order;
  }

  private async generateNumber(): Promise<string> {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = `ORD-${date}-${randomInt(1000, 9999)}`;
      if (!(await this.orderModel.exists({ number: candidate })))
        return candidate;
    }
    return `ORD-${date}-${Date.now().toString().slice(-6)}`;
  }
}
