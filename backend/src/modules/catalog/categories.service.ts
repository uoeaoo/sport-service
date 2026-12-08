import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { slugify } from '../../common/utils/slug.util';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { AuditService } from '../audit/audit.service';
import { Category, type CategoryDocument } from './schemas/category.schema';
import {
  Subcategory,
  type SubcategoryDocument,
} from './schemas/subcategory.schema';
import {
  Product,
  PRODUCT_STATUSES,
  type ProductDocument,
} from './schemas/product.schema';
import type {
  CreateCategoryDto,
  CreateSubcategoryDto,
  UpdateCategoryAttributesDto,
  UpdateCategoryDto,
  UpdateSubcategoryDto,
} from './dto/category.dto';

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export interface SubcategoryNode {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  productCount: number;
}

export interface CategoryAttributeNode {
  key: string;
  label: string;
  values: string[];
  isMain: boolean;
  isFilterable: boolean;
  affectsPrice: boolean;
  sortOrder: number;
}

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  previewImage: string | null;
  sortOrder: number;
  productCount: number;
  attributes: CategoryAttributeNode[];
  subcategories: SubcategoryNode[];
}

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name)
    private readonly categoryModel: Model<CategoryDocument>,
    @InjectModel(Subcategory.name)
    private readonly subcategoryModel: Model<SubcategoryDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    private readonly audit: AuditService,
  ) {}

  /** Дерево категорий с количеством активных товаров. */
  async search(
    term: string,
    limit = 5,
  ): Promise<{ id: string; name: string; slug: string }[]> {
    const rx = new RegExp(escapeRegex(term), 'i');
    const categories = await this.categoryModel
      .find({ name: rx })
      .sort({ sortOrder: 1, name: 1 })
      .limit(limit)
      .exec();
    return categories.map((category) => ({
      id: category._id.toString(),
      name: category.name,
      slug: category.slug,
    }));
  }

  async tree(): Promise<CategoryNode[]> {
    const [categories, subcategories, categoryCounts, subcategoryCounts] =
      await Promise.all([
        this.categoryModel.find().sort({ sortOrder: 1, name: 1 }).exec(),
        this.subcategoryModel.find().sort({ sortOrder: 1, name: 1 }).exec(),
        this.productModel.aggregate<{ _id: Types.ObjectId; count: number }>([
          { $match: { status: PRODUCT_STATUSES.ACTIVE } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
        ]),
        this.productModel.aggregate<{ _id: Types.ObjectId; count: number }>([
          { $match: { status: PRODUCT_STATUSES.ACTIVE } },
          { $group: { _id: '$subcategory', count: { $sum: 1 } } },
        ]),
      ]);

    const categoryCountMap = new Map(
      categoryCounts.map((row) => [row._id.toString(), row.count]),
    );
    const subcategoryCountMap = new Map(
      subcategoryCounts.map((row) => [row._id.toString(), row.count]),
    );
    const byCategory = new Map<string, SubcategoryNode[]>();

    for (const sub of subcategories) {
      const key = sub.category.toString();
      const list = byCategory.get(key) ?? [];
      list.push({
        id: sub._id.toString(),
        name: sub.name,
        slug: sub.slug,
        sortOrder: sub.sortOrder,
        productCount: subcategoryCountMap.get(sub._id.toString()) ?? 0,
      });
      byCategory.set(key, list);
    }

    return categories.map((category) => ({
      id: category._id.toString(),
      name: category.name,
      slug: category.slug,
      description: category.description ?? null,
      previewImage: category.previewImage ?? null,
      sortOrder: category.sortOrder,
      attributes: (category.attributes ?? []).map((attribute) => ({
        key: attribute.key,
        label: attribute.label,
        values: attribute.values ?? [],
        isMain: attribute.isMain,
        isFilterable: attribute.isFilterable,
        affectsPrice: attribute.affectsPrice,
        sortOrder: attribute.sortOrder,
      })),
      productCount: categoryCountMap.get(category._id.toString()) ?? 0,
      subcategories: byCategory.get(category._id.toString()) ?? [],
    }));
  }

  async assertPair(
    categoryId: string,
    subcategoryId: string,
  ): Promise<{ category: CategoryDocument; subcategory: SubcategoryDocument }> {
    if (!isValidObjectId(categoryId) || !isValidObjectId(subcategoryId)) {
      throw new BadRequestException('Некорректная категория или подкатегория');
    }
    const [category, subcategory] = await Promise.all([
      this.categoryModel.findById(categoryId).exec(),
      this.subcategoryModel.findById(subcategoryId).exec(),
    ]);
    if (!category) throw new BadRequestException('Категория не найдена');
    if (!subcategory) throw new BadRequestException('Подкатегория не найдена');
    if (subcategory.category.toString() !== category._id.toString()) {
      throw new BadRequestException(
        'Подкатегория не относится к выбранной категории',
      );
    }
    return { category, subcategory };
  }

  async createCategory(
    dto: CreateCategoryDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<CategoryDocument> {
    const name = dto.name.trim();
    const duplicate = await this.categoryModel.findOne({ name }).exec();
    if (duplicate)
      throw new ConflictException('Категория с таким названием уже существует');

    const created = await this.categoryModel.create({
      name,
      slug: await this.uniqueCategorySlug(name),
      description: dto.description,
      previewImage: dto.previewImage ?? null,
      sortOrder: dto.sortOrder ?? 0,
    });

    await this.audit.record({
      actor,
      action: 'category.create',
      entity: 'category',
      entityId: created._id.toString(),
      meta: { name },
      ...meta,
    });
    return created;
  }

  async updateCategory(
    id: string,
    dto: UpdateCategoryDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<CategoryDocument> {
    const category = await this.getCategory(id);
    if (dto.name && dto.name.trim() !== category.name) {
      const duplicate = await this.categoryModel
        .findOne({ name: dto.name.trim(), _id: { $ne: category._id } })
        .exec();
      if (duplicate)
        throw new ConflictException(
          'Категория с таким названием уже существует',
        );
      category.name = dto.name.trim();
    }
    if (dto.description !== undefined) category.description = dto.description;
    if (dto.previewImage !== undefined)
      category.previewImage = dto.previewImage;
    if (dto.sortOrder !== undefined) category.sortOrder = dto.sortOrder;
    await category.save();

    await this.audit.record({
      actor,
      action: 'category.update',
      entity: 'category',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return category;
  }

  async setAttributes(
    id: string,
    dto: UpdateCategoryAttributesDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<CategoryDocument> {
    const category = await this.getCategory(id);
    const usedKeys = new Set<string>();

    const attributes = dto.attributes.map((attribute, index) => {
      const label = attribute.label.trim();
      let key = (attribute.key?.trim() || slugify(label))
        .replace(/[^a-z0-9_]/g, '_')
        .replace(/^_+|_+$/g, '');
      if (!key) key = `attr_${index + 1}`;
      if (usedKeys.has(key)) {
        throw new BadRequestException(
          `Параметр с кодом «${key}» уже есть в категории`,
        );
      }
      usedKeys.add(key);

      const values = [
        ...new Set(
          attribute.values.map((value) => value.trim()).filter(Boolean),
        ),
      ];
      if (values.length === 0) {
        throw new BadRequestException(
          `У параметра «${label}» должен быть хотя бы один вариант`,
        );
      }

      return {
        key,
        label,
        values,
        isMain: attribute.isMain ?? false,
        isFilterable: attribute.isFilterable ?? true,
        affectsPrice: attribute.affectsPrice ?? false,
        sortOrder: attribute.sortOrder ?? index,
      };
    });

    if (attributes.filter((attribute) => attribute.isMain).length > 2) {
      throw new BadRequestException(
        'Основных параметров может быть не больше двух',
      );
    }
    if (attributes.filter((attribute) => attribute.affectsPrice).length > 1) {
      throw new BadRequestException(
        'Только один параметр категории может влиять на цену',
      );
    }

    category.attributes = attributes;
    await category.save();

    await this.audit.record({
      actor,
      action: 'category.attributes.update',
      entity: 'category',
      entityId: id,
      meta: { count: attributes.length },
      ...meta,
    });
    return category;
  }

  async deleteCategory(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const category = await this.getCategory(id);
    const [products, subcategories] = await Promise.all([
      this.productModel.countDocuments({ category: category._id }).exec(),
      this.subcategoryModel.countDocuments({ category: category._id }).exec(),
    ]);
    if (products > 0 || subcategories > 0) {
      throw new ConflictException(
        'Нельзя удалить категорию, пока в ней есть подкатегории или товары',
      );
    }
    await category.deleteOne();
    await this.audit.record({
      actor,
      action: 'category.delete',
      entity: 'category',
      entityId: id,
      ...meta,
    });
  }

  async createSubcategory(
    categoryId: string,
    dto: CreateSubcategoryDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<SubcategoryDocument> {
    const category = await this.getCategory(categoryId);
    const name = dto.name.trim();
    const duplicate = await this.subcategoryModel
      .findOne({ category: category._id, name })
      .exec();
    if (duplicate)
      throw new ConflictException(
        'Подкатегория с таким названием уже существует',
      );

    const created = await this.subcategoryModel.create({
      name,
      slug: await this.uniqueSubcategorySlug(category._id, name),
      category: category._id,
      sortOrder: dto.sortOrder ?? 0,
    });

    await this.audit.record({
      actor,
      action: 'subcategory.create',
      entity: 'subcategory',
      entityId: created._id.toString(),
      meta: { categoryId, name },
      ...meta,
    });
    return created;
  }

  async updateSubcategory(
    id: string,
    dto: UpdateSubcategoryDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<SubcategoryDocument> {
    const subcategory = await this.getSubcategory(id);
    if (dto.name && dto.name.trim() !== subcategory.name) {
      const duplicate = await this.subcategoryModel
        .findOne({
          category: subcategory.category,
          name: dto.name.trim(),
          _id: { $ne: subcategory._id },
        })
        .exec();
      if (duplicate)
        throw new ConflictException(
          'Подкатегория с таким названием уже существует',
        );
      subcategory.name = dto.name.trim();
    }
    if (dto.sortOrder !== undefined) subcategory.sortOrder = dto.sortOrder;
    await subcategory.save();

    await this.audit.record({
      actor,
      action: 'subcategory.update',
      entity: 'subcategory',
      entityId: id,
      ...meta,
    });
    return subcategory;
  }

  async deleteSubcategory(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const subcategory = await this.getSubcategory(id);
    const products = await this.productModel
      .countDocuments({ subcategory: subcategory._id })
      .exec();
    if (products > 0) {
      throw new ConflictException(
        'Нельзя удалить подкатегорию, пока в ней есть товары',
      );
    }
    await subcategory.deleteOne();
    await this.audit.record({
      actor,
      action: 'subcategory.delete',
      entity: 'subcategory',
      entityId: id,
      ...meta,
    });
  }

  async getCategory(id: string): Promise<CategoryDocument> {
    if (!isValidObjectId(id))
      throw new NotFoundException('Категория не найдена');
    const category = await this.categoryModel.findById(id).exec();
    if (!category) throw new NotFoundException('Категория не найдена');
    return category;
  }

  async getSubcategory(id: string): Promise<SubcategoryDocument> {
    if (!isValidObjectId(id))
      throw new NotFoundException('Подкатегория не найдена');
    const subcategory = await this.subcategoryModel.findById(id).exec();
    if (!subcategory) throw new NotFoundException('Подкатегория не найдена');
    return subcategory;
  }

  private async uniqueCategorySlug(name: string): Promise<string> {
    const base = slugify(name) || 'category';
    let candidate = base;
    let index = 2;
    while (await this.categoryModel.exists({ slug: candidate })) {
      candidate = `${base}-${index}`;
      index += 1;
    }
    return candidate;
  }

  private async uniqueSubcategorySlug(
    categoryId: Types.ObjectId,
    name: string,
  ): Promise<string> {
    const base = slugify(name) || 'subcategory';
    let candidate = base;
    let index = 2;
    while (
      await this.subcategoryModel.exists({
        category: categoryId,
        slug: candidate,
      })
    ) {
      candidate = `${base}-${index}`;
      index += 1;
    }
    return candidate;
  }
}
