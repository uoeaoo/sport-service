import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type LegalDocumentDocument = HydratedDocument<LegalDocument>;

/**
 * Юридическая информация: правила обработки ПДн, политика конфиденциальности,
 * куки и другие документы. Текст хранится как HTML из rich-редактора.
 */
@Schema({ timestamps: true, collection: 'legal_documents' })
export class LegalDocument {
  @Prop({ type: String, required: true, trim: true })
  title!: string;

  /** Стабильный адрес страницы: /legal/privacy-policy */
  @Prop({ type: String, required: true, unique: true, index: true, trim: true })
  slug!: string;

  /** HTML документа (очищается от опасной разметки при сохранении). */
  @Prop({ type: String, required: true })
  content!: string;

  /** Статус отображения: выключенный документ не отдаётся на витрину. */
  @Prop({ type: Boolean, default: true, index: true })
  isVisible!: boolean;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;

  /** Редакция: 1 при создании, +1 при каждом изменении текста. */
  @Prop({ type: Number, default: 1 })
  version!: number;

  /** Документ, на который ссылается согласие на обработку ПДн. */
  @Prop({ type: Boolean, default: false })
  isConsentDocument!: boolean;
}

export const LegalDocumentSchema = SchemaFactory.createForClass(LegalDocument);
LegalDocumentSchema.index({ isVisible: 1, sortOrder: 1 });
