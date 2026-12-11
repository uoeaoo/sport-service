import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { toMinor } from '../../common/utils/money.util';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { AuditService } from '../audit/audit.service';
import {
  DeliveryMethod,
  type DeliveryMethodDocument,
} from './schemas/delivery-method.schema';
import {
  PaymentMethod,
  type PaymentMethodDocument,
} from './schemas/payment-method.schema';
import { Order, type OrderDocument } from './schemas/order.schema';
import type {
  CreateDeliveryMethodDto,
  CreatePaymentMethodDto,
  UpdateDeliveryMethodDto,
  UpdatePaymentMethodDto,
} from './dto/orders.dto';

@Injectable()
export class MethodsService {
  constructor(
    @InjectModel(DeliveryMethod.name)
    private readonly deliveryModel: Model<DeliveryMethodDocument>,
    @InjectModel(PaymentMethod.name)
    private readonly paymentModel: Model<PaymentMethodDocument>,
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    private readonly audit: AuditService,
  ) {}

  listDelivery(activeOnly: boolean): Promise<DeliveryMethodDocument[]> {
    const filter = activeOnly ? { isActive: true } : {};
    return this.deliveryModel
      .find(filter)
      .sort({ sortOrder: 1, name: 1 })
      .exec();
  }

  listPayment(activeOnly: boolean): Promise<PaymentMethodDocument[]> {
    const filter = activeOnly ? { isActive: true } : {};
    return this.paymentModel
      .find(filter)
      .sort({ sortOrder: 1, name: 1 })
      .exec();
  }

  async getDelivery(
    id: string,
    activeOnly: boolean,
  ): Promise<DeliveryMethodDocument> {
    if (!isValidObjectId(id))
      throw new NotFoundException('Метод доставки не найден');
    const doc = await this.deliveryModel.findById(id).exec();
    if (!doc || (activeOnly && !doc.isActive)) {
      throw new NotFoundException('Метод доставки не найден');
    }
    return doc;
  }

  async getPayment(
    id: string,
    activeOnly: boolean,
  ): Promise<PaymentMethodDocument> {
    if (!isValidObjectId(id))
      throw new NotFoundException('Метод оплаты не найден');
    const doc = await this.paymentModel.findById(id).exec();
    if (!doc || (activeOnly && !doc.isActive)) {
      throw new NotFoundException('Метод оплаты не найден');
    }
    return doc;
  }

  async createDelivery(
    dto: CreateDeliveryMethodDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<DeliveryMethodDocument> {
    const created = await this.deliveryModel.create({
      name: dto.name.trim(),
      isActive: dto.isActive ?? true,
      isPickup: dto.isPickup ?? false,
      priceMinor: toMinor(dto.price ?? 0),
      sortOrder: dto.sortOrder ?? 0,
    });
    await this.audit.record({
      actor,
      action: 'delivery_method.create',
      entity: 'delivery_method',
      entityId: created._id.toString(),
      meta: { name: created.name },
      ...meta,
    });
    return created;
  }

  async updateDelivery(
    id: string,
    dto: UpdateDeliveryMethodDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<DeliveryMethodDocument> {
    const doc = await this.getDelivery(id, false);
    if (dto.name !== undefined) doc.name = dto.name.trim();
    if (dto.isActive !== undefined) doc.isActive = dto.isActive;
    if (dto.isPickup !== undefined) doc.isPickup = dto.isPickup;
    if (dto.price !== undefined) doc.priceMinor = toMinor(dto.price);
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;
    await doc.save();

    await this.audit.record({
      actor,
      action: 'delivery_method.update',
      entity: 'delivery_method',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return doc;
  }

  async deleteDelivery(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const doc = await this.getDelivery(id, false);
    const used = await this.orderModel
      .countDocuments({ deliveryMethod: doc._id })
      .exec();
    if (used > 0)
      throw new ConflictException(
        'Метод используется в заказах — отключите его вместо удаления',
      );
    await doc.deleteOne();
    await this.audit.record({
      actor,
      action: 'delivery_method.delete',
      entity: 'delivery_method',
      entityId: id,
      ...meta,
    });
  }

  async createPayment(
    dto: CreatePaymentMethodDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<PaymentMethodDocument> {
    const created = await this.paymentModel.create({
      name: dto.name.trim(),
      isActive: dto.isActive ?? true,
      sortOrder: dto.sortOrder ?? 0,
      requiresRequisites: dto.requiresRequisites ?? false,
    });
    await this.audit.record({
      actor,
      action: 'payment_method.create',
      entity: 'payment_method',
      entityId: created._id.toString(),
      meta: { name: created.name },
      ...meta,
    });
    return created;
  }

  async updatePayment(
    id: string,
    dto: UpdatePaymentMethodDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<PaymentMethodDocument> {
    const doc = await this.getPayment(id, false);
    if (dto.name !== undefined) doc.name = dto.name.trim();
    if (dto.isActive !== undefined) doc.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;
    if (dto.requiresRequisites !== undefined) {
      doc.requiresRequisites = dto.requiresRequisites;
    }
    await doc.save();

    await this.audit.record({
      actor,
      action: 'payment_method.update',
      entity: 'payment_method',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return doc;
  }

  async deletePayment(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const doc = await this.getPayment(id, false);
    const used = await this.orderModel
      .countDocuments({ paymentMethod: doc._id })
      .exec();
    if (used > 0)
      throw new ConflictException(
        'Метод используется в заказах — отключите его вместо удаления',
      );
    await doc.deleteOne();
    await this.audit.record({
      actor,
      action: 'payment_method.delete',
      entity: 'payment_method',
      entityId: id,
      ...meta,
    });
  }
}
