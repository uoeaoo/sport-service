import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type FaqItemDocument = HydratedDocument<FaqItem>;

/** Вопрос-ответ для блока FAQ на витрине. */
@Schema({ timestamps: true, collection: 'faq_items' })
export class FaqItem {
  @Prop({ type: String, required: true, trim: true })
  question!: string;

  @Prop({ type: String, required: true, trim: true })
  answer!: string;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;
}

export const FaqItemSchema = SchemaFactory.createForClass(FaqItem);
