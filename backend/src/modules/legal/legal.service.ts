import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { slugify } from '../../common/utils/slug.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import { AuditService } from '../audit/audit.service';
import {
  LegalDocument,
  type LegalDocumentDocument,
} from './schemas/legal-document.schema';
import { sanitizeLegalHtml } from './legal.sanitizer';
import {
  toLegalDocumentResponse,
  toLegalListItem,
  type LegalDocumentResponse,
  type LegalListItem,
} from './legal.mapper';
import type {
  CreateLegalDocumentDto,
  UpdateLegalDocumentDto,
} from './dto/legal.dto';

@Injectable()
export class LegalService {
  constructor(
    @InjectModel(LegalDocument.name)
    private readonly legalModel: Model<LegalDocumentDocument>,
    private readonly audit: AuditService,
  ) {}

  /** includeHidden=false — только документы, видимые на витрине. */
  async list(includeHidden: boolean): Promise<LegalListItem[]> {
    const filter = includeHidden ? {} : { isVisible: true };
    const docs = await this.legalModel
      .find(filter)
      .sort({ sortOrder: 1, title: 1 })
      .exec();
    return docs.map(toLegalListItem);
  }

  async getById(id: string): Promise<LegalDocumentResponse> {
    return toLegalDocumentResponse(await this.findDocument(id));
  }

  async getVisibleBySlug(slug: string): Promise<LegalDocumentResponse> {
    const doc = await this.legalModel.findOne({ slug, isVisible: true }).exec();
    if (!doc) throw new NotFoundException('Документ не найден');
    return toLegalDocumentResponse(doc);
  }

  async create(
    dto: CreateLegalDocumentDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<LegalDocumentResponse> {
    const title = dto.title.trim();
    const created = await this.legalModel.create({
      title,
      slug: await this.uniqueSlug(title),
      content: sanitizeLegalHtml(dto.content),
      isVisible: dto.isVisible ?? true,
      sortOrder: dto.sortOrder ?? 0,
      version: 1,
      isConsentDocument: dto.isConsentDocument ?? false,
    });

    // Согласие может ссылаться только на один документ.
    if (created.isConsentDocument) {
      await this.legalModel.updateMany(
        { _id: { $ne: created._id } },
        { $set: { isConsentDocument: false } },
      );
    }

    await this.audit.record({
      actor,
      action: 'legal.create',
      entity: 'legal_document',
      entityId: created._id.toString(),
      meta: { title, slug: created.slug, isVisible: created.isVisible },
      ...meta,
    });

    return toLegalDocumentResponse(created);
  }

  async update(
    id: string,
    dto: UpdateLegalDocumentDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<LegalDocumentResponse> {
    const doc = await this.findDocument(id);

    if (dto.title !== undefined) doc.title = dto.title.trim();
    if (dto.content !== undefined) {
      const content = sanitizeLegalHtml(dto.content);
      // Версия = редакция текста: меняется только при изменении содержимого.
      if (content !== doc.content) {
        doc.content = content;
        doc.version = (doc.version ?? 0) + 1;
      }
    }
    if (dto.isVisible !== undefined) doc.isVisible = dto.isVisible;
    if (dto.sortOrder !== undefined) doc.sortOrder = dto.sortOrder;
    if (dto.isConsentDocument !== undefined)
      doc.isConsentDocument = dto.isConsentDocument;
    await doc.save();

    if (doc.isConsentDocument) {
      await this.legalModel.updateMany(
        { _id: { $ne: doc._id } },
        { $set: { isConsentDocument: false } },
      );
    }

    await this.audit.record({
      actor,
      action: 'legal.update',
      entity: 'legal_document',
      entityId: id,
      meta: { fields: Object.keys(dto), isVisible: doc.isVisible },
      ...meta,
    });

    return toLegalDocumentResponse(doc);
  }

  async remove(
    id: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<void> {
    const doc = await this.findDocument(id);
    await doc.deleteOne();
    await this.audit.record({
      actor,
      action: 'legal.delete',
      entity: 'legal_document',
      entityId: id,
      meta: { title: doc.title, slug: doc.slug },
      ...meta,
    });
  }

  /** Документ, на который ссылается согласие на обработку ПДн. */
  async getConsentDocument(): Promise<{
    slug: string;
    version: number;
  } | null> {
    const doc = await this.legalModel
      .findOne({ isConsentDocument: true, isVisible: true })
      .sort({ updatedAt: -1 })
      .exec();
    return doc ? { slug: doc.slug, version: doc.version } : null;
  }

  private async findDocument(id: string): Promise<LegalDocumentDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Документ не найден');
    const doc = await this.legalModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Документ не найден');
    return doc;
  }

  private async uniqueSlug(title: string): Promise<string> {
    const base = slugify(title) || 'document';
    let candidate = base;
    let index = 2;
    while (await this.legalModel.exists({ slug: candidate })) {
      candidate = `${base}-${index}`;
      index += 1;
    }
    return candidate;
  }
}
