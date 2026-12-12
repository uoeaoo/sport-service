import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  paginate,
  offsetOf,
  PaginationQueryDto,
  type PaginatedResult,
} from '../../common/dto/pagination.dto';
import { fromMinor } from '../../common/utils/money.util';
import { slugify } from '../../common/utils/slug.util';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { AuditService } from '../audit/audit.service';
import { Article, type ArticleDocument } from './schemas/article.schema';
import type { CreateArticleDto, UpdateArticleDto } from './dto/content.dto';

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export interface ArticleResponse {
  id: string;
  title: string;
  slug: string;
  content: string;
  shortDescription: string | null;
  coverUrl: string | null;
  previewImageUrl: string | null;
  isPublished: boolean;
  recommendedProducts: {
    id: string;
    name: string;
    slug: string;
    price: number;
    image: string | null;
  }[];
  createdAt?: Date;
  updatedAt?: Date;
}

function toArticleResponse(doc: ArticleDocument): ArticleResponse {
  const recommended = (doc.recommendedProducts ?? []) as unknown as Array<{
    _id?: Types.ObjectId;
    name?: string;
    slug?: string;
    priceMinor?: number;
    images?: string[];
  }>;

  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    content: doc.content,
    shortDescription: doc.shortDescription ?? null,
    coverUrl: doc.coverUrl ?? null,
    previewImageUrl: doc.previewImageUrl ?? null,
    isPublished: doc.isPublished,
    recommendedProducts: recommended
      .filter((item) => item && item._id && item.name)
      .map((item) => ({
        id: item._id!.toString(),
        name: item.name!,
        slug: item.slug ?? '',
        price: fromMinor(item.priceMinor ?? 0),
        image: item.images?.[0] ?? null,
      })),
    createdAt: (doc as unknown as { createdAt?: Date }).createdAt,
    updatedAt: (doc as unknown as { updatedAt?: Date }).updatedAt,
  };
}

@Injectable()
export class ArticlesService {
  constructor(
    @InjectModel(Article.name)
    private readonly articleModel: Model<ArticleDocument>,
    private readonly audit: AuditService,
  ) {}

  async list(
    query: PaginationQueryDto & { search?: string },
    publicOnly: boolean,
  ): Promise<PaginatedResult<ArticleResponse>> {
    const filter: Record<string, unknown> = {};
    if (publicOnly) filter.isPublished = true;
    if (query.search?.trim()) {
      const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ title: rx }, { shortDescription: rx }];
    }

    const [docs, total] = await Promise.all([
      this.articleModel
        .find(filter)
        .populate('recommendedProducts', 'name slug priceMinor images')
        .sort({ createdAt: -1 })
        .skip(offsetOf(query))
        .limit(query.limit)
        .exec(),
      this.articleModel.countDocuments(filter).exec(),
    ]);

    return paginate(
      docs.map(toArticleResponse),
      total,
      query.page,
      query.limit,
    );
  }

  async getBySlug(slug: string, publicOnly: boolean): Promise<ArticleResponse> {
    const filter: Record<string, unknown> = isValidObjectId(slug)
      ? { _id: slug }
      : { slug };
    if (publicOnly) filter.isPublished = true;
    const doc = await this.articleModel
      .findOne(filter)
      .populate('recommendedProducts', 'name slug priceMinor images')
      .exec();
    if (!doc) throw new NotFoundException('Статья не найдена');
    return toArticleResponse(doc);
  }

  async create(
    dto: CreateArticleDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<ArticleResponse> {
    const created = await this.articleModel.create({
      title: dto.title.trim(),
      slug: await this.uniqueSlug(dto.title),
      content: dto.content,
      shortDescription: dto.shortDescription ?? null,
      coverUrl: dto.coverUrl ?? null,
      previewImageUrl: dto.previewImageUrl ?? null,
      isPublished: dto.isPublished ?? true,
      recommendedProducts: (dto.recommendedProductIds ?? []).map(
        (id) => new Types.ObjectId(id),
      ),
    });

    await created.populate(
      'recommendedProducts',
      'name slug priceMinor images',
    );
    await this.audit.record({
      actor,
      action: 'article.create',
      entity: 'article',
      entityId: created._id.toString(),
      meta: { title: created.title },
      ...meta,
    });
    return toArticleResponse(created);
  }

  async update(
    id: string,
    dto: UpdateArticleDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<ArticleResponse> {
    const doc = await this.getDocument(id);
    if (dto.title !== undefined) doc.title = dto.title.trim();
    if (dto.content !== undefined) doc.content = dto.content;
    if (dto.shortDescription !== undefined)
      doc.shortDescription = dto.shortDescription;
    if (dto.coverUrl !== undefined) doc.coverUrl = dto.coverUrl;
    if (dto.previewImageUrl !== undefined)
      doc.previewImageUrl = dto.previewImageUrl;
    if (dto.isPublished !== undefined) doc.isPublished = dto.isPublished;
    if (dto.recommendedProductIds !== undefined) {
      doc.recommendedProducts = dto.recommendedProductIds.map(
        (productId) => new Types.ObjectId(productId),
      );
    }
    await doc.save();
    await doc.populate('recommendedProducts', 'name slug priceMinor images');

    await this.audit.record({
      actor,
      action: 'article.update',
      entity: 'article',
      entityId: id,
      meta: { fields: Object.keys(dto) },
      ...meta,
    });
    return toArticleResponse(doc);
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
      action: 'article.delete',
      entity: 'article',
      entityId: id,
      ...meta,
    });
  }

  async getDocument(id: string): Promise<ArticleDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Статья не найдена');
    const doc = await this.articleModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Статья не найдена');
    return doc;
  }

  private async uniqueSlug(title: string): Promise<string> {
    const base = slugify(title) || 'article';
    let candidate = base;
    let index = 2;
    while (await this.articleModel.exists({ slug: candidate })) {
      candidate = `${base}-${index}`;
      index += 1;
    }
    return candidate;
  }
}

export { toArticleResponse };
