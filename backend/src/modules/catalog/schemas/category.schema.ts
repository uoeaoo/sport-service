import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CategoryDocument = HydratedDocument<Category>;

/** Параметр категории: набор значений + роль в карточке и фильтрах. */
@Schema({ _id: false })
export class CategoryAttribute {
  @Prop({ type: String, required: true, trim: true })
  key!: string;

  @Prop({ type: String, required: true, trim: true })
  label!: string;

  @Prop({ type: [String], default: [] })
  values!: string[];

  /** Основной параметр — показывается в карточке (не больше двух). */
  @Prop({ type: Boolean, default: false })
  isMain!: boolean;

  /** Используется в фильтрах каталога. */
  @Prop({ type: Boolean, default: true })
  isFilterable!: boolean;

  /** Единственный параметр, который влияет на цену варианта. */
  @Prop({ type: Boolean, default: false })
  affectsPrice!: boolean;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;
}

const CategoryAttributeSchema = SchemaFactory.createForClass(CategoryAttribute);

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

  @Prop({ type: String, default: null })
  previewImage?: string | null;

  @Prop({ type: [CategoryAttributeSchema], default: [] })
  attributes!: CategoryAttribute[];
}

export const CategorySchema = SchemaFactory.createForClass(Category);
// Защита от дублей при одновременных запросах (проверка в сервисе — для понятной ошибки).
CategorySchema.index({ name: 1 }, { unique: true });
