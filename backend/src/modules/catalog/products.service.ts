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
  popular: { views: -1, createdAt: -1 },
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
        { sku: rx },
      ];
    }

    if (query.discount === 'only') {
      filter.discountPercent = { $gt: 0 };
    } else if (query.discount === 'without') {
      filter.$and = [
        ...((filter.$and as unknown[]) ?? []),
        { $or: [{ discountPercent: null }, { discountPercent: { $lte: 0 } }] },
      ];
    }

    if (query.filters) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(query.filters);
      } catch {
        throw new BadRequestException('Некорректный формат фильтров');
      }
      if (parsed && typeof parsed === 'object') {
        const conditions: FilterQuery<ProductDocument>[] = [];
        for (const [key, raw] of Object.entries(
          parsed as Record<string, unknown>,
        )) {
          const values = (Array.isArray(raw) ? raw : [raw])
            .map((value) => String(value))
            .filter(Boolean)
            .slice(0, 50);
          if (values.length === 0) continue;
          conditions.push({
            $or: [
              { attributes: { $elemMatch: { key, value: { $in: values } } } },
              {
                variantAttributes: {
                  $elemMatch: { key, values: { $in: values } },
                },
              },
            ],
          });
        }
        if (conditions.length > 0) filter.$and = conditions;
      }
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

  /** Проверка параметров и вариантных цен относительно настроек категории. */
  private assertCatalogFields(
    dto: {
      attributes?: { key: string; value: string }[];
      variantAttributes?: { key: string; values: string[] }[];
      variantPrices?: { key: string; value: string; price: number }[];
      characteristics?: { key: string; value: string }[];
    },
    category: {
      attributes?: { key: string; values: string[]; affectsPrice: boolean }[];
    },
  ): void {
    const definitions = new Map(
      (category.attributes ?? []).map((attribute) => [
        attribute.key,
        attribute,
      ]),
    );
    const seen = new Set<string>();

    for (const attribute of dto.attributes ?? []) {
      const definition = definitions.get(attribute.key);
      if (!definition) {
        throw new BadRequestException(
          `Параметр «${attribute.key}» не настроен для этой категории`,
        );
      }
      if (!definition.values.includes(attribute.value)) {
        throw new BadRequestException(
          `Значение «${attribute.value}» недопустимо для параметра «${definition.key}»`,
        );
      }
      if (seen.has(attribute.key)) {
        throw new BadRequestException(
          `Параметр «${definition.key}» заполнен несколько раз`,
        );
      }
      seen.add(attribute.key);
    }

    const variantMap = new Map<string, string[]>();
    for (const variant of dto.variantAttributes ?? []) {
      const definition = definitions.get(variant.key);
      if (!definition) {
        throw new BadRequestException(
          `Параметр «${variant.key}» не настроен для этой категории`,
        );
      }
      const values = [
        ...new Set(variant.values.map((value) => value.trim()).filter(Boolean)),
      ];
      if (values.length === 0) {
        throw new BadRequestException(
          `У вариативного параметра «${definition.key}» нет значений`,
        );
      }
      for (const value of values) {
        if (!definition.values.includes(value)) {
          throw new BadRequestException(
            `Значение «${value}» недопустимо для параметра «${definition.key}»`,
          );
        }
      }
      if (seen.has(variant.key)) {
        throw new BadRequestException(
          `Параметр «${definition.key}» одновременно обычный и вариативный`,
        );
      }
      variantMap.set(variant.key, values);
    }

    const priceDefinition = (category.attributes ?? []).find(
      (attribute) => attribute.affectsPrice,
    );
    const variants = new Set<string>();
    for (const variant of dto.variantPrices ?? []) {
      if (!priceDefinition || variant.key !== priceDefinition.key) {
        throw new BadRequestException(
          'Цену можно задавать только для параметра, отмеченного «влияет на цену»',
        );
      }
      if (!priceDefinition.values.includes(variant.value)) {
        throw new BadRequestException(
          `Значение «${variant.value}» недопустимо для параметра «${variant.key}»`,
        );
      }
      const allowed = variantMap.get(variant.key);
      if (allowed && !allowed.includes(variant.value)) {
        throw new BadRequestException(
          `Для параметра «${variant.key}» значение «${variant.value}» не выбрано у товара`,
        );
      }
      const variantKey = `${variant.key}:${variant.value}`;
      if (variants.has(variantKey)) {
        throw new BadRequestException(
          `Цена для «${variant.value}» задана несколько раз`,
        );
      }
      variants.add(variantKey);
    }

    for (const characteristic of dto.characteristics ?? []) {
      if (!characteristic.key.trim() || !characteristic.value.trim()) {
        throw new BadRequestException(
          'В характеристиках должны быть заполнены ключ и значение',
        );
      }
    }
  }

  async incrementViews(idOrSlug: string): Promise<{ views: number }> {
    const product = await this.getDocument(idOrSlug);
    const updated = await this.productModel
      .findByIdAndUpdate(product._id, { $inc: { views: 1 } }, { new: true })
      .exec();
    return { views: updated?.views ?? product.views + 1 };
  }

  async incrementPurchases(
    items: { productId: string; quantity: number }[],
    session?: ClientSession,
  ): Promise<void> {
    if (items.length === 0) return;
    await this.productModel.bulkWrite(
      items.map((item) => ({
        updateOne: {
          filter: { _id: new Types.ObjectId(item.productId) },
          update: { $inc: { purchases: item.quantity } },
        },
      })),
      { session },
    );
  }

  /** Похожие: та же категория и совпадение по основным параметрам. */
  async similar(idOrSlug: string, limit = 4): Promise<ProductResponse[]> {
    const product = await this.getDocument(idOrSlug);
    const categoryRef = product.category as unknown as {
      _id?: Types.ObjectId;
      toString(): string;
    };
    const categoryId = (categoryRef._id ?? categoryRef).toString();
    const category = await this.categories.getCategory(categoryId);
    const mainKeys = new Set(
      (category.attributes ?? [])
        .filter((attribute) => attribute.isMain)
        .map((attribute) => attribute.key),
    );
    const conditions: FilterQuery<ProductDocument>[] = [];
    for (const key of mainKeys) {
      const values = [
        ...(product.attributes ?? [])
          .filter((attribute) => attribute.key === key)
          .map((attribute) => attribute.value),
        ...(product.variantAttributes ?? [])
          .filter((attribute) => attribute.key === key)
          .flatMap((attribute) => attribute.values ?? []),
      ];
      if (values.length === 0) continue;
      conditions.push({
        $or: [
          { attributes: { $elemMatch: { key, value: { $in: values } } } },
          {
            variantAttributes: { $elemMatch: { key, values: { $in: values } } },
          },
        ],
      });
    }

    if (conditions.length === 0) return [];

    const docs = await this.productModel
      .find({
        _id: { $ne: product._id },
        category: new Types.ObjectId(categoryId),
        status: PRODUCT_STATUSES.ACTIVE,
        $and: conditions,
      })
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .limit(Math.min(limit, 8))
      .exec();
    return docs.map(toProductResponse);
  }

  /** Сравнение: только товары одной категории, максимум 3. */
  async compare(ids: string[]): Promise<ProductResponse[]> {
    const unique = [...new Set(ids)].filter((id) => isValidObjectId(id));
    if (unique.length === 0) return [];
    if (unique.length > 3) {
      throw new BadRequestException('Сравнивать можно не больше трёх товаров');
    }

    const docs = await this.productModel
      .find({ _id: { $in: unique }, status: PRODUCT_STATUSES.ACTIVE })
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .exec();

    if (docs.length !== unique.length) {
      throw new NotFoundException('Часть товаров не найдена');
    }
    const categoryIds = new Set(
      docs.map((doc) => {
        const category = doc.category as unknown as {
          _id?: Types.ObjectId;
          toString(): string;
        };
        return (category._id ?? category).toString();
      }),
    );
    if (categoryIds.size > 1) {
      throw new BadRequestException(
        'Сравнивать можно только товары из одной категории',
      );
    }

    const byId = new Map(docs.map((doc) => [doc._id.toString(), doc]));
    return unique.map((id) => toProductResponse(byId.get(id)!));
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

    this.assertCatalogFields(dto, pair.category);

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
      includesWarrantyCard: dto.includesWarrantyCard ?? false,
      includesManual: dto.includesManual ?? false,
      manualUrl: dto.manualUrl ?? null,
      sku: dto.sku?.trim() || undefined,
      attributes: dto.attributes ?? [],
      variantAttributes: dto.variantAttributes ?? [],
      variantPrices: (dto.variantPrices ?? []).map((variant) => ({
        key: variant.key,
        value: variant.value,
        priceMinor: toMinor(variant.price),
      })),
      characteristics: dto.characteristics ?? [],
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
    if (dto.sku !== undefined) update.sku = dto.sku.trim() || undefined;
    if (dto.includesWarrantyCard !== undefined) {
      update.includesWarrantyCard = dto.includesWarrantyCard;
    }
    if (dto.includesManual !== undefined)
      update.includesManual = dto.includesManual;
    if (dto.manualUrl !== undefined)
      update.manualUrl = dto.manualUrl.trim() || null;
    if (dto.attributes !== undefined) update.attributes = dto.attributes;
    if (dto.variantAttributes !== undefined) {
      update.variantAttributes = dto.variantAttributes.map((attribute) => ({
        key: attribute.key,
        values: [
          ...new Set(
            attribute.values.map((value) => value.trim()).filter(Boolean),
          ),
        ],
      }));
    }
    if (dto.variantPrices !== undefined) {
      update.variantPrices = dto.variantPrices.map((variant) => ({
        key: variant.key,
        value: variant.value,
        priceMinor: toMinor(variant.price),
      }));
    }
    if (dto.characteristics !== undefined) {
      update.characteristics = dto.characteristics;
    }
    if (dto.images !== undefined) update.images = dto.images;

    if (dto.categoryId !== undefined || dto.subcategoryId !== undefined) {
      const nextCategoryId = dto.categoryId ?? product.category.toString();
      const categoryChanged = nextCategoryId !== product.category.toString();
      const pair = await this.categories.assertPair(
        nextCategoryId,
        dto.subcategoryId ?? product.subcategory.toString(),
      );
      update.category = pair.category._id;
      update.subcategory = pair.subcategory._id;

      // Параметры привязаны к категории: сбрасываем их только при реальной смене.
      if (categoryChanged) {
        if (dto.attributes === undefined) update.attributes = [];
        if (dto.variantAttributes === undefined) update.variantAttributes = [];
        update.variantPrices = [];
      }
    }

    this.assertCatalogFields(
      {
        attributes: (dto.attributes ?? product.attributes ?? []).map(
          (item) => ({
            key: item.key,
            value: item.value,
          }),
        ),
        variantPrices:
          dto.variantPrices ??
          (product.variantPrices ?? []).map((item) => ({
            key: item.key,
            value: item.value,
            price: item.priceMinor / 100,
          })),
        characteristics: dto.characteristics ?? [],
      },
      await this.categories.getCategory(
        (update.category as Types.ObjectId | undefined)?.toString() ??
          product.category.toString(),
      ),
    );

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
