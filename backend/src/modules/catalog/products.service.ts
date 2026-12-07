import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  ClientSession,
  FilterQuery,
  isValidObjectId,
  Model,
  Types,
} from 'mongoose';
import { toMinor } from '../../common/utils/money.util';
import { slugify } from '../../common/utils/slug.util';
import {
  paginate,
  offsetOf,
  type PaginatedResult,
} from '../../common/dto/pagination.dto';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { AuditService } from '../audit/audit.service';
import { CategoriesService } from './categories.service';
import { toProductResponse, type ProductResponse } from './catalog.mapper';
import {
  Product,
  PRODUCT_STATUSES,
  type ProductDocument,
} from './schemas/product.schema';
import type { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import type { ProductSort, QueryProductsDto } from './dto/query-products.dto';

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORT_MAP: Record<ProductSort, Record<string, 1 | -1>> = {
  new: { createdAt: -1 },
  price_asc: { priceMinor: 1 },
  price_desc: { priceMinor: -1 },
  name: { name: 1 },
};

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    private readonly categories: CategoriesService,
    private readonly audit: AuditService,
  ) {}

  async list(
    query: QueryProductsDto,
    publicOnly: boolean,
  ): Promise<PaginatedResult<ProductResponse>> {
    const filter: FilterQuery<ProductDocument> = {};

    if (publicOnly) filter.status = PRODUCT_STATUSES.ACTIVE;
    else if (query.status) filter.status = query.status;

    if (query.categoryId)
      filter.category = this.toObjectId(query.categoryId, 'категории');
    if (query.subcategoryId)
      filter.subcategory = this.toObjectId(query.subcategoryId, 'подкатегории');

    if (query.search?.trim()) {
      const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [
        { name: rx },
        { shortDescription: rx },
        { description: rx },
      ];
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      const price: { $gte?: number; $lte?: number } = {};
      if (query.minPrice !== undefined) price.$gte = toMinor(query.minPrice);
      if (query.maxPrice !== undefined) price.$lte = toMinor(query.maxPrice);
      filter.priceMinor = price;
    }

    const [docs, total] = await Promise.all([
      this.productModel
        .find(filter)
        .populate('category', 'name slug')
        .populate('subcategory', 'name slug')
        .sort(SORT_MAP[query.sort ?? 'new'])
        .skip(offsetOf(query))
        .limit(query.limit)
        .exec(),
      this.productModel.countDocuments(filter).exec(),
    ]);

    return paginate(
      docs.map(toProductResponse),
      total,
      query.page,
      query.limit,
    );
  }

  async findOne(
    idOrSlug: string,
    publicOnly: boolean,
  ): Promise<ProductResponse> {
    const doc = await this.getDocument(idOrSlug);
    if (publicOnly && doc.status !== PRODUCT_STATUSES.ACTIVE) {
      throw new NotFoundException('Товар не найден');
    }
    return toProductResponse(doc);
  }

  /** Документы с populated category/subcategory — для заказов и проверок. */
  async getDocument(idOrSlug: string): Promise<ProductDocument> {
    const filter: FilterQuery<ProductDocument> = isValidObjectId(idOrSlug)
      ? { _id: idOrSlug }
      : { slug: idOrSlug };
    const doc = await this.productModel
      .findOne(filter)
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .exec();
    if (!doc) throw new NotFoundException('Товар не найден');
    return doc;
  }

  async findRawById(id: string): Promise<ProductDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Товар не найден');
    const doc = await this.productModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Товар не найден');
    return doc;
  }

  async create(
    dto: CreateProductDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<ProductResponse> {
    const pair = await this.categories.assertPair(
      dto.categoryId,
      dto.subcategoryId,
    );

    const created = await this.productModel.create({
      name: dto.name.trim(),
      slug: await this.uniqueSlug(dto.name),
      description: dto.description ?? null,
      shortDescription: dto.shortDescription ?? null,
      priceMinor: toMinor(dto.price),
      discountPercent: dto.discountPercent ?? null,
      loyaltyDiscountPercent: dto.loyaltyDiscountPercent ?? null,
      stock: dto.stock,
      category: pair.category._id,
      subcategory: pair.subcategory._id,
      status: dto.status ?? PRODUCT_STATUSES.ACTIVE,
      isNew: dto.isNew ?? false,
      isHit: dto.isHit ?? false,
      isSale: dto.isSale ?? false,
      images: dto.images ?? [],
    });

    await created.populate([
      { path: 'category', select: 'name slug' },
      { path: 'subcategory', select: 'name slug' },
    ]);

    await this.audit.record({
      actor,
      action: 'product.create',
      entity: 'product',
      entityId: created._id.toString(),
      meta: { name: created.name, price: dto.price, stock: dto.stock },
      ...meta,
    });

    return toProductResponse(created);
  }

  async update(
    id: string,
    dto: UpdateProductDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<ProductResponse> {
    const product = await this.findRawById(id);
    const update: Record<string, unknown> = {};

    if (dto.name !== undefined) update.name = dto.name.trim();
    if (dto.description !== undefined) update.description = dto.description;
    if (dto.shortDescription !== undefined)
      update.shortDescription = dto.shortDescription;
    if (dto.price !== undefined) update.priceMinor = toMinor(dto.price);
    if (dto.discountPercent !== undefined)
      update.discountPercent = dto.discountPercent;
    if (dto.loyaltyDiscountPercent !== undefined) {
      update.loyaltyDiscountPercent = dto.loyaltyDiscountPercent;
    }
    if (dto.stock !== undefined) update.stock = dto.stock;
    if (dto.status !== undefined) update.status = dto.status;
    if (dto.isNew !== undefined) update.isNew = dto.isNew;
    if (dto.isHit !== undefined) update.isHit = dto.isHit;
    if (dto.isSale !== undefined) update.isSale = dto.isSale;
    if (dto.images !== undefined) update.images = dto.images;

    if (dto.categoryId !== undefined || dto.subcategoryId !== undefined) {
      const pair = await this.categories.assertPair(
        dto.categoryId ?? product.category.toString(),
        dto.subcategoryId ?? product.subcategory.toString(),
      );
      update.category = pair.category._id;
      update.subcategory = pair.subcategory._id;
    }

    const updated = await this.productModel
      .findByIdAndUpdate(
        product._id,
        { $set: update },
        { new: true, runValidators: true },
      )
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .exec();

    if (!updated) throw new NotFoundException('Товар не найден');

    await this.audit.record({
      actor,
      action: 'product.update',
      entity: 'product',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });

    return toProductResponse(updated);
  }

  async remove(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const product = await this.findRawById(id);
    await product.deleteOne();
    await this.audit.record({
      actor,
      action: 'product.delete',
      entity: 'product',
      entityId: id,
      meta: { name: product.name },
      ...meta,
    });
  }

  /**
   * Резервирует товар на складе (атомарно). При нехватке откатывает уже
   * зарезервированное и бросает 409.
   */
  async reserveStock(
    items: { productId: string; quantity: number }[],
    session?: ClientSession,
  ): Promise<void> {
    const reserved: { productId: string; quantity: number }[] = [];
    for (const item of items) {
      const updated = await this.productModel
        .findOneAndUpdate(
          { _id: item.productId, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session },
        )
        .exec();
      if (!updated) {
        // В транзакции откат сделает MongoDB; без неё возвращаем только зарезервированное.
        if (!session) await this.releaseStock(reserved);
        throw new ConflictException('Недостаточно товара на складе');
      }
      reserved.push(item);
    }
  }

  async releaseStock(
    items: { productId: string; quantity: number }[],
  ): Promise<void> {
    for (const item of items) {
      await this.productModel
        .updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } })
        .exec();
    }
  }

  async countAll(): Promise<number> {
    return this.productModel.countDocuments().exec();
  }

  private toObjectId(value: string, label: string): Types.ObjectId {
    if (!isValidObjectId(value))
      throw new BadRequestException(`Некорректный идентификатор ${label}`);
    return new Types.ObjectId(value);
  }

  private async uniqueSlug(name: string): Promise<string> {
    const base = slugify(name) || 'product';
    let candidate = base;
    let index = 2;
    while (await this.productModel.exists({ slug: candidate })) {
      candidate = `${base}-${index}`;
      index += 1;
    }
    return candidate;
  }
}
