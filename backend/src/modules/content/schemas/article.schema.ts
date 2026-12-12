import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ArticleDocument = HydratedDocument<Article>;

@Schema({ timestamps: true, collection: 'articles' })
export class Article {
  @Prop({ type: String, required: true, trim: true })
  title!: string;

  @Prop({ type: String, required: true, unique: true, index: true, trim: true })
  slug!: string;

  @Prop({ type: String, required: true })
  content!: string;

  @Prop({ type: String, default: null })
  shortDescription?: string | null;

  @Prop({ type: String, default: null })
  coverUrl?: string | null;

  @Prop({ type: String, default: null })
  previewImageUrl?: string | null;

  @Prop({ type: Boolean, default: true, index: true })
  isPublished!: boolean;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Product' }], default: [] })
  recommendedProducts!: Types.ObjectId[];
}

export const ArticleSchema = SchemaFactory.createForClass(Article);
ArticleSchema.index({ createdAt: -1 });
