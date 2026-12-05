import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, isValidObjectId, Model, Types } from 'mongoose';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import { AuditService } from '../audit/audit.service';
import {
  LoyaltyCard,
  type LoyaltyCardDocument,
} from './schemas/loyalty-card.schema';
import type {
  CreateLoyaltyCardDto,
  UpdateLoyaltyCardDto,
} from './dto/loyalty-card.dto';

@Injectable()
export class LoyaltyService {
  constructor(
    @InjectModel(LoyaltyCard.name)
    private readonly cardModel: Model<LoyaltyCardDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly audit: AuditService,
  ) {}

  list(includeInactive = true): Promise<LoyaltyCardDocument[]> {
    const filter = includeInactive ? {} : { isActive: true };
    return this.cardModel.find(filter).sort({ sortOrder: 1, name: 1 }).exec();
  }

  async getById(id: string): Promise<LoyaltyCardDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Карта не найдена');
    const card = await this.cardModel.findById(id).exec();
    if (!card) throw new NotFoundException('Карта не найдена');
    return card;
  }

  async create(
    dto: CreateLoyaltyCardDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<LoyaltyCardDocument> {
    const created = await this.cardModel.create({
      name: dto.name.trim(),
      discountPercent: dto.discountPercent,
      isActive: dto.isActive ?? true,
      sortOrder: dto.sortOrder ?? 0,
    });

    await this.audit.record({
      actor,
      action: 'loyalty_card.create',
      entity: 'loyalty_card',
      entityId: created._id.toString(),
      meta: { name: created.name, discountPercent: created.discountPercent },
      ...meta,
    });
    return created;
  }

  async update(
    id: string,
    dto: UpdateLoyaltyCardDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<LoyaltyCardDocument> {
    const card = await this.getById(id);
    if (dto.name !== undefined) card.name = dto.name.trim();
    if (dto.discountPercent !== undefined)
      card.discountPercent = dto.discountPercent;
    if (dto.isActive !== undefined) card.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) card.sortOrder = dto.sortOrder;
    await card.save();

    await this.audit.record({
      actor,
      action: 'loyalty_card.update',
      entity: 'loyalty_card',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return card;
  }

  async remove(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const card = await this.getById(id);
    const used = await this.connection.collection('users').countDocuments({
      loyaltyCardId: new Types.ObjectId(card._id),
    });
    if (used > 0) {
      throw new ConflictException(
        'Карта выдана клиентам — отключите её вместо удаления',
      );
    }
    await card.deleteOne();
    await this.audit.record({
      actor,
      action: 'loyalty_card.delete',
      entity: 'loyalty_card',
      entityId: id,
      meta: { name: card.name },
      ...meta,
    });
  }
}
