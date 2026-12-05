import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { ROLES, type Role } from '../../../common/types/auth.types';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({
    type: String,
    required: true,
    enum: Object.values(ROLES),
    index: true,
  })
  role!: Role;

  /** Логин сотрудника/администратора. У клиента отсутствует. */
  @Prop({
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    lowercase: true,
  })
  login?: string;

  /** Почта клиента (и опционально сотрудника). */
  @Prop({
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    lowercase: true,
  })
  email?: string;

  @Prop({ type: String, required: true, select: false })
  passwordHash!: string;

  @Prop({ type: String, trim: true })
  firstName?: string;

  @Prop({ type: String, trim: true })
  lastName?: string;

  @Prop({ type: String, trim: true })
  middleName?: string;

  @Prop({ type: String, trim: true })
  phone?: string;

  @Prop({ type: String, trim: true })
  deliveryAddress?: string;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Date, default: null })
  emailVerifiedAt?: Date | null;

  @Prop({ type: Boolean, default: false })
  loyaltyMember!: boolean;

  @Prop({ type: String, unique: true, sparse: true, trim: true })
  loyaltyCardNumber?: string;

  /** Карта лояльности из справочника (название + скидка). */
  @Prop({ type: Types.ObjectId, ref: 'LoyaltyCard', default: null })
  loyaltyCardId?: Types.ObjectId | null;

  /** Права сотрудника. У администратора игнорируются — у него полный доступ. */
  @Prop({ type: [String], default: [] })
  permissions!: string[];

  /** Согласие на обработку персональных данных (152-ФЗ). */
  @Prop({ type: Boolean, default: false })
  personalDataConsent!: boolean;

  @Prop({ type: Date, default: null })
  personalDataConsentAt?: Date | null;

  /** IP, с которого проставлена галочка — доказательство для проверок. */
  @Prop({ type: String, default: null })
  personalDataConsentIp?: string | null;

  @Prop({ type: String, default: null })
  personalDataConsentPolicyVersion?: string | null;

  @Prop({ type: Date, default: null })
  lastLoginAt?: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ role: 1, createdAt: -1 });
