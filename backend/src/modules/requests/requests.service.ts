import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { AuditService } from '../audit/audit.service';
import {
  ContactRequest,
  REQUEST_STATUSES,
  type ContactRequestDocument,
  type RequestStatus,
} from './schemas/contact-request.schema';
import type {
  CreateContactRequestDto,
  UpdateContactRequestDto,
} from './dto/contact-request.dto';

@Injectable()
export class RequestsService {
  constructor(
    @InjectModel(ContactRequest.name)
    private readonly requestModel: Model<ContactRequestDocument>,
    private readonly audit: AuditService,
  ) {}

  private view(doc: ContactRequestDocument) {
    return {
      id: doc._id.toString(),
      name: doc.name,
      phone: doc.phone,
      email: doc.email ?? '',
      message: doc.message ?? '',
      source: doc.source,
      sourcePage: doc.sourcePage ?? '',
      status: doc.status,
      comment: doc.comment ?? '',
      statusHistory: (doc.statusHistory ?? []).map((item) => ({
        status: item.status,
        comment: item.comment ?? '',
        changedAt: item.changedAt ?? null,
      })),
      personalDataConsent: doc.personalDataConsent,
      readAt: doc.readAt ?? null,
      createdAt: (doc as unknown as { createdAt?: Date }).createdAt,
    };
  }

  private historyEntry(
    status: RequestStatus,
    actor?: AuthenticatedUser,
    comment = '',
  ) {
    return {
      status,
      comment,
      changedAt: new Date(),
      changedBy: actor ? new Types.ObjectId(actor.id) : null,
    };
  }

  async create(dto: CreateContactRequestDto, meta: RequestMeta) {
    const created = await this.requestModel.create({
      name: dto.name.trim(),
      phone: dto.phone.trim(),
      email: dto.email?.trim().toLowerCase() ?? '',
      message: dto.message?.trim() ?? '',
      source: dto.source,
      sourcePage: dto.sourcePage?.trim() ?? '',
      personalDataConsent: dto.personalDataConsent,
      statusHistory: [
        this.historyEntry(REQUEST_STATUSES.NEW, undefined, 'Заявка создана'),
      ],
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    await this.audit.record({
      action: 'request.create',
      entity: 'contact_request',
      entityId: created._id,
      meta: { source: dto.source, sourcePage: dto.sourcePage ?? null },
      ...meta,
    });
    return { id: created._id.toString(), message: 'Заявка отправлена' };
  }

  async list(status?: 'NEW' | 'IN_PROGRESS' | 'DONE') {
    const filter = status ? { status } : {};
    const [items, unread] = await Promise.all([
      this.requestModel.find(filter).sort({ createdAt: -1 }).limit(200).exec(),
      this.requestModel.countDocuments({ status: REQUEST_STATUSES.NEW }).exec(),
    ]);
    return { items: items.map((item) => this.view(item)), unread };
  }

  async unreadCount() {
    return {
      unread: await this.requestModel
        .countDocuments({ status: REQUEST_STATUSES.NEW })
        .exec(),
    };
  }

  async update(
    id: string,
    dto: UpdateContactRequestDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    if (!isValidObjectId(id)) return null;
    const request = await this.requestModel.findById(id).exec();
    if (!request) return null;

    const nextComment = dto.comment?.trim();
    if (nextComment !== undefined) request.comment = nextComment;
    if (dto.status && dto.status !== request.status) {
      request.status = dto.status;
      request.statusHistory = [
        ...(request.statusHistory ?? []),
        this.historyEntry(dto.status, actor, nextComment ?? ''),
      ];
    }
    request.readAt ??= new Date();
    request.readBy ??= new Types.ObjectId(actor.id);
    await request.save();

    await this.audit.record({
      actor,
      action: 'request.update',
      entity: 'contact_request',
      entityId: request._id,
      meta: {
        status: request.status,
        hasComment: Boolean(request.comment),
        comment: request.comment ?? '',
      },
      ...meta,
    });
    return this.view(request);
  }

  async markRead(id: string, actor: AuthenticatedUser) {
    if (!isValidObjectId(id)) return null;
    const request = await this.requestModel.findById(id).exec();
    if (!request) return null;
    if (request.status === REQUEST_STATUSES.NEW) {
      request.status = REQUEST_STATUSES.IN_PROGRESS;
      request.statusHistory = [
        ...(request.statusHistory ?? []),
        this.historyEntry(
          REQUEST_STATUSES.IN_PROGRESS,
          actor,
          'Принято в обработку',
        ),
      ];
    }
    request.readAt ??= new Date();
    request.readBy ??= new Types.ObjectId(actor.id);
    await request.save();
    return this.view(request);
  }

  async markAllRead(actor: AuthenticatedUser) {
    const requests = await this.requestModel
      .find({ status: REQUEST_STATUSES.NEW })
      .exec();
    const now = new Date();
    for (const request of requests) {
      request.status = REQUEST_STATUSES.IN_PROGRESS;
      request.readAt = now;
      request.readBy = new Types.ObjectId(actor.id);
      request.statusHistory = [
        ...(request.statusHistory ?? []),
        this.historyEntry(
          REQUEST_STATUSES.IN_PROGRESS,
          actor,
          'Принято в обработку',
        ),
      ];
      await request.save();
    }
    return { message: 'Все заявки взяты в работу' };
  }
}
