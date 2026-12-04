import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type SubcategoryDocument = HydratedDocument<Subcategory>;

@Schema({ timestamps: true, collection: 'subcategories' })
export class Subcategory {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, required: true, trim: true })
  slug!: string;

  @Prop({ type: Types.ObjectId, ref: 'Category', required: true, index: true })
  category!: Types.ObjectId;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;
}

export const SubcategorySchema = SchemaFactory.createForClass(Subcategory);
SubcategorySchema.index({ category: 1, slug: 1 }, { unique: true });
SubcategorySchema.index({ category: 1, name: 1 }, { unique: true });
