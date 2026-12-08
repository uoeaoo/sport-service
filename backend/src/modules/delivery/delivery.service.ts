import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { slugify } from '../../common/utils/slug.util';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import {
  DeliveryRegion,
  type DeliveryRegionDocument,
} from './schemas/delivery-region.schema';
import type {
  CreateDeliveryRegionDto,
  UpdateDeliveryRegionDto,
} from './dto/delivery-region.dto';

@Injectable()
export class DeliveryService {
  constructor(
    @InjectModel(DeliveryRegion.name)
    private readonly regionModel: Model<DeliveryRegionDocument>,
    private readonly audit: AuditService,
  ) {}

  private view(region: DeliveryRegionDocument) {
    return {
      id: region._id.toString(),
      name: region.name,
      slug: region.slug,
      isActive: region.isActive,
      sortOrder: region.sortOrder,
      options: (region.options ?? []).map((option) => ({
        name: option.name,
        time: option.time ?? '',
        cost: option.costMinor / 100,
        note: option.note ?? '',
      })),
      pickupPoints: (region.pickupPoints ?? []).map((point) => ({
        name: point.name,
        address: point.address,
        phone: point.phone ?? '',
        schedule: point.schedule ?? '',
      })),
    };
  }

  async listPublic() {
    const regions = await this.regionModel
      .find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .exec();
    return regions.map((region) => this.view(region));
  }

  async listAll() {
    const regions = await this.regionModel
      .find()
      .sort({ sortOrder: 1, name: 1 })
      .exec();
    return regions.map((region) => this.view(region));
  }

  private async getRegion(id: string): Promise<DeliveryRegionDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Регион не найден');
    const region = await this.regionModel.findById(id).exec();
    if (!region) throw new NotFoundException('Регион не найден');
    return region;
  }

  private async uniqueSlug(name: string, ignoreId?: string): Promise<string> {
    const base = slugify(name) || 'region';
    let slug = base;
    let index = 1;
    while (
      await this.regionModel.exists({
        slug,
        ...(ignoreId ? { _id: { $ne: ignoreId } } : {}),
      })
    ) {
      slug = `${base}-${index++}`;
    }
    return slug;
  }

  async create(
    dto: CreateDeliveryRegionDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const created = await this.regionModel.create({
      name: dto.name.trim(),
      slug: await this.uniqueSlug(dto.name),
      isActive: dto.isActive ?? true,
      sortOrder: dto.sortOrder ?? 0,
      options: (dto.options ?? []).map((option) => ({
        name: option.name.trim(),
        time: option.time?.trim() ?? '',
        costMinor: Math.round((option.cost ?? 0) * 100),
        note: option.note?.trim() ?? '',
      })),
      pickupPoints: dto.pickupPoints ?? [],
    });

    await this.audit.record({
      actor,
      action: 'delivery_region.create',
      entity: 'delivery_region',
      entityId: created._id.toString(),
      meta: { name: created.name },
      ...meta,
    });
    return this.view(created);
  }

  async update(
    id: string,
    dto: UpdateDeliveryRegionDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const region = await this.getRegion(id);
    if (dto.name !== undefined && dto.name.trim() !== region.name) {
      region.name = dto.name.trim();
      region.slug = await this.uniqueSlug(region.name, id);
    }
    if (dto.isActive !== undefined) region.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) region.sortOrder = dto.sortOrder;
    if (dto.options !== undefined) {
      region.options = dto.options.map((option) => ({
        name: option.name.trim(),
        time: option.time?.trim() ?? '',
        costMinor: Math.round((option.cost ?? 0) * 100),
        note: option.note?.trim() ?? '',
      }));
    }
    if (dto.pickupPoints !== undefined) region.pickupPoints = dto.pickupPoints;
    await region.save();

    await this.audit.record({
      actor,
      action: 'delivery_region.update',
      entity: 'delivery_region',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return this.view(region);
  }

  async remove(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const region = await this.getRegion(id);
    await region.deleteOne();
    await this.audit.record({
      actor,
      action: 'delivery_region.delete',
      entity: 'delivery_region',
      entityId: id,
      meta: { name: region.name },
      ...meta,
    });
  }
}
