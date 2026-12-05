import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CategoryDocument = HydratedDocument<Category>;

@Schema({ timestamps: true, collection: 'categories' })
export class Category {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, unique: true, index: true, trim: true })
  slug!: string;

  @Prop({ type: String, trim: true, default: null })
  description?: string | null;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;
}

export const CategorySchema = SchemaFactory.createForClass(Category);
// Защита от дублей при одновременных запросах (проверка в сервисе — для понятной ошибки).
CategorySchema.index({ name: 1 }, { unique: true });
