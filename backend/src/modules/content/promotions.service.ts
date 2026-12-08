import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  paginate,
  offsetOf,
  PaginationQueryDto,
  type PaginatedResult,
} from '../../common/dto/pagination.dto';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { AuditService } from '../audit/audit.service';
import { Promotion, type PromotionDocument } from './schemas/promotion.schema';
import type { CreatePromotionDto, UpdatePromotionDto } from './dto/content.dto';

export type PromotionStatus = 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'DISABLED';

export interface PromotionResponse {
  id: string;
  name: string;
  text: string;
  startsAt: Date;
  endsAt: Date;
  isActive: boolean;
  status: PromotionStatus;
  targets: { type: string; refId: string }[];
  imageUrl: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

function computeStatus(
  doc: PromotionDocument,
  now = Date.now(),
): PromotionStatus {
  if (!doc.isActive) return 'DISABLED';
  if (doc.startsAt.getTime() > now) return 'UPCOMING';
  if (doc.endsAt.getTime() < now) return 'EXPIRED';
  return 'ACTIVE';
}

function toPromotionResponse(doc: PromotionDocument): PromotionResponse {
  return {
    id: doc._id.toString(),
    name: doc.name,
    text: doc.text,
    startsAt: doc.startsAt,
    endsAt: doc.endsAt,
    isActive: doc.isActive,
    status: computeStatus(doc),
    targets: (doc.targets ?? []).map((target) => ({
      type: target.type,
      refId: target.refId.toString(),
    })),
    imageUrl: doc.imageUrl ?? null,
    createdAt: (doc as unknown as { createdAt?: Date }).createdAt,
    updatedAt: (doc as unknown as { updatedAt?: Date }).updatedAt,
  };
}

@Injectable()
export class PromotionsService {
  constructor(
    @InjectModel(Promotion.name)
    private readonly promotionModel: Model<PromotionDocument>,
    private readonly audit: AuditService,
  ) {}

  async listActive(): Promise<PromotionResponse[]> {
    const now = new Date();
    const docs = await this.promotionModel
      .find({ isActive: true, startsAt: { $lte: now }, endsAt: { $gte: now } })
      .sort({ endsAt: 1 })
      .exec();
    return docs.map(toPromotionResponse);
  }

  async list(
    query: PaginationQueryDto & { isActive?: boolean; search?: string },
  ): Promise<PaginatedResult<PromotionResponse>> {
    const filter: Record<string, unknown> = {};
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    if (query.search?.trim()) {
      filter.name = new RegExp(
        query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i',
      );
    }

    const [docs, total] = await Promise.all([
      this.promotionModel
        .find(filter)
        .sort({ startsAt: -1 })
        .skip(offsetOf(query))
        .limit(query.limit)
        .exec(),
      this.promotionModel.countDocuments(filter).exec(),
    ]);
    return paginate(
      docs.map(toPromotionResponse),
      total,
      query.page,
      query.limit,
    );
  }

  async create(
    dto: CreatePromotionDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<PromotionResponse> {
    const { startsAt, endsAt } = this.parseDates(dto.startsAt, dto.endsAt);
    const created = await this.promotionModel.create({
      name: dto.name.trim(),
      text: dto.text,
      startsAt,
      endsAt,
      isActive: dto.isActive ?? true,
      targets: dto.targets.map((target) => ({
        type: target.type,
        refId: new Types.ObjectId(target.refId),
      })),
      imageUrl: dto.imageUrl ?? null,
    });

    await this.audit.record({
      actor,
      action: 'promotion.create',
      entity: 'promotion',
      entityId: created._id.toString(),
      meta: { name: created.name },
      ...meta,
    });
    return toPromotionResponse(created);
  }

  async update(
    id: string,
    dto: UpdatePromotionDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<PromotionResponse> {
    const doc = await this.getDocument(id);

    const startsAt = dto.startsAt ? new Date(dto.startsAt) : doc.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : doc.endsAt;
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      throw new BadRequestException('Некорректные даты акции');
    }
    if (endsAt.getTime() <= startsAt.getTime()) {
      throw new BadRequestException(
        'Дата окончания должна быть позже даты начала',
      );
    }

    if (dto.name !== undefined) doc.name = dto.name.trim();
    if (dto.text !== undefined) doc.text = dto.text;
    if (dto.isActive !== undefined) doc.isActive = dto.isActive;
    if (dto.imageUrl !== undefined) doc.imageUrl = dto.imageUrl || null;
    doc.startsAt = startsAt;
    doc.endsAt = endsAt;
    if (dto.targets !== undefined) {
      doc.targets = dto.targets.map((target) => ({
        type: target.type,
        refId: new Types.ObjectId(target.refId),
      }));
    }
    await doc.save();

    await this.audit.record({
      actor,
      action: 'promotion.update',
      entity: 'promotion',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return toPromotionResponse(doc);
  }

  async remove(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const doc = await this.getDocument(id);
    await doc.deleteOne();
    await this.audit.record({
      actor,
      action: 'promotion.delete',
      entity: 'promotion',
      entityId: id,
      ...meta,
    });
  }

  async getDocument(id: string): Promise<PromotionDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Акция не найдена');
    const doc = await this.promotionModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Акция не найдена');
    return doc;
  }

  private parseDates(
    startsAtRaw: string,
    endsAtRaw: string,
  ): { startsAt: Date; endsAt: Date } {
    const startsAt = new Date(startsAtRaw);
    const endsAt = new Date(endsAtRaw);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      throw new BadRequestException('Некорректные даты акции');
    }
    if (endsAt.getTime() <= startsAt.getTime()) {
      throw new BadRequestException(
        'Дата окончания должна быть позже даты начала',
      );
    }
    return { startsAt, endsAt };
  }
}

export { toPromotionResponse };
