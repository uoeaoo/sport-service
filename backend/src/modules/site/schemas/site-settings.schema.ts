import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SiteSettingsDocument = HydratedDocument<SiteSettings>;

export const SOCIAL_ICONS = [
  'vk',
  'telegram',
  'whatsapp',
  'max',
  'youtube',
  'avito',
] as const;
export type SocialIcon = (typeof SOCIAL_ICONS)[number];

@Schema({ _id: false })
export class ContactItem {
  @Prop({ type: String, default: '', trim: true })
  label!: string;

  @Prop({ type: String, required: true, trim: true })
  value!: string;
}

const ContactItemSchema = SchemaFactory.createForClass(ContactItem);

@Schema({ _id: false })
export class AddressItem {
  @Prop({ type: String, default: '', trim: true })
  label!: string;

  @Prop({ type: [String], default: [] })
  lines!: string[];
}

const AddressItemSchema = SchemaFactory.createForClass(AddressItem);

@Schema({ _id: false })
export class SocialItem {
  @Prop({ type: String, required: true })
  icon!: SocialIcon;

  @Prop({ type: String, required: true, trim: true })
  url!: string;
}

const SocialItemSchema = SchemaFactory.createForClass(SocialItem);

/** Единственный документ с контактами и соцсетями для витрины. */
@Schema({ timestamps: true, collection: 'site_settings' })
export class SiteSettings {
  @Prop({ type: String, default: 'main', unique: true })
  key!: string;

  @Prop({ type: [ContactItemSchema], default: [] })
  phones!: ContactItem[];

  @Prop({ type: [ContactItemSchema], default: [] })
  emails!: ContactItem[];

  @Prop({ type: [AddressItemSchema], default: [] })
  addresses!: AddressItem[];

  @Prop({ type: [ContactItemSchema], default: [] })
  schedule!: ContactItem[];

  @Prop({ type: [SocialItemSchema], default: [] })
  socials!: SocialItem[];

  @Prop({ type: String, default: '', trim: true })
  mapAddress?: string;
}

export const SiteSettingsSchema = SchemaFactory.createForClass(SiteSettings);
