import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import type { RequestMeta } from '../../common/utils/request-meta.util';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import {
  ContactRequest,
  REQUEST_STATUSES,
  type ContactRequestDocument,
} from './schemas/contact-request.schema';
import type { CreateContactRequestDto } from './dto/contact-request.dto';

@Injectable()
export class RequestsService {
  constructor(
    @InjectModel(ContactRequest.name)
    private readonly requestModel: Model<ContactRequestDocument>,
  ) {}

  private view(doc: ContactRequestDocument) {
    return {
      id: doc._id.toString(),
      name: doc.name,
      phone: doc.phone,
      email: doc.email ?? '',
      message: doc.message ?? '',
      source: doc.source,
      status: doc.status,
      personalDataConsent: doc.personalDataConsent,
      readAt: doc.readAt ?? null,
      createdAt: (doc as unknown as { createdAt?: Date }).createdAt,
    };
  }

  async create(dto: CreateContactRequestDto, meta: RequestMeta) {
    const created = await this.requestModel.create({
      name: dto.name.trim(),
      phone: dto.phone.trim(),
      email: dto.email?.trim().toLowerCase() ?? '',
      message: dto.message?.trim() ?? '',
      source: dto.source,
      personalDataConsent: dto.personalDataConsent,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return { id: created._id.toString(), message: 'Заявка отправлена' };
  }

  async list(status?: 'NEW' | 'READ') {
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

  async markRead(id: string, actor: AuthenticatedUser) {
    if (!isValidObjectId(id)) return null;
    const request = await this.requestModel.findById(id).exec();
    if (!request) return null;
    if (request.status !== REQUEST_STATUSES.READ) {
      request.status = REQUEST_STATUSES.READ;
      request.readAt = new Date();
      request.readBy = new Types.ObjectId(actor.id);
      await request.save();
    }
    return this.view(request);
  }

  async markAllRead(actor: AuthenticatedUser) {
    await this.requestModel
      .updateMany(
        { status: REQUEST_STATUSES.NEW },
        {
          status: REQUEST_STATUSES.READ,
          readAt: new Date(),
          readBy: new Types.ObjectId(actor.id),
        },
      )
      .exec();
    return { message: 'Все заявки прочитаны' };
  }
}
