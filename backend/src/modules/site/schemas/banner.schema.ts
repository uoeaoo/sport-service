import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type BannerSlideDocument = HydratedDocument<BannerSlide>;

export const BANNER_BUTTON_STYLES = [
  'primary',
  'secondary',
  'outline',
] as const;
export type BannerButtonStyle = (typeof BANNER_BUTTON_STYLES)[number];

@Schema({ _id: false })
export class BannerButton {
  @Prop({ type: String, required: true, trim: true })
  label!: string;

  @Prop({ type: String, required: true, trim: true })
  href!: string;

  @Prop({ type: String, enum: BANNER_BUTTON_STYLES, default: 'primary' })
  style!: BannerButtonStyle;
}

const BannerButtonSchema = SchemaFactory.createForClass(BannerButton);

/** Слайд главного баннера. Текст, бейдж и кнопки настраиваются в админке. */
@Schema({ timestamps: true, collection: 'banner_slides' })
export class BannerSlide {
  @Prop({ type: String, required: true, trim: true })
  title!: string;

  @Prop({ type: String, default: '', trim: true })
  subtitle?: string;

  @Prop({ type: String, required: true, trim: true })
  imageUrl!: string;

  @Prop({ type: String, default: '', trim: true })
  imageAlt?: string;

  @Prop({ type: String, default: '#FFFFFF' })
  textColor!: string;

  @Prop({ type: String, default: '', trim: true })
  badgeText?: string;

  @Prop({ type: String, default: '#FFFFFF' })
  badgeTextColor!: string;

  @Prop({ type: String, default: '#2F6DB9' })
  badgeBackgroundColor!: string;

  @Prop({ type: String, default: '' })
  badgeBorderColor?: string;

  @Prop({ type: [BannerButtonSchema], default: [] })
  buttons!: BannerButton[];

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Number, default: 0 })
  sortOrder!: number;
}

export const BannerSlideSchema = SchemaFactory.createForClass(BannerSlide);

/** Уникальность id в поддокументах не нужна, но тип нужен для TS. */
export type BannerSlideId = Types.ObjectId;
