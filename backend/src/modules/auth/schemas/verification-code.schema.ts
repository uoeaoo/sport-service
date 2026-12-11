import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type VerificationCodeDocument = HydratedDocument<VerificationCode>;

export const CODE_PURPOSES = {
  REGISTER: 'REGISTER',
  LOGIN: 'LOGIN',
  EMAIL_CHANGE: 'EMAIL_CHANGE',
  ORDER_CLAIM: 'ORDER_CLAIM',
} as const;

export type CodePurpose = (typeof CODE_PURPOSES)[keyof typeof CODE_PURPOSES];

@Schema({ timestamps: true, collection: 'verification_codes' })
export class VerificationCode {
  @Prop({
    type: String,
    required: true,
    index: true,
    lowercase: true,
    trim: true,
  })
  email!: string;

  @Prop({ type: String, required: true })
  codeHash!: string;

  @Prop({ type: String, required: true, enum: Object.values(CODE_PURPOSES) })
  purpose!: CodePurpose;

  @Prop({ type: Date, required: true })
  expiresAt!: Date;

  @Prop({ type: Number, default: 0 })
  attempts!: number;

  @Prop({ type: Date, default: null })
  consumedAt?: Date | null;

  createdAt?: Date;
}

export const VerificationCodeSchema =
  SchemaFactory.createForClass(VerificationCode);
VerificationCodeSchema.index({ email: 1, purpose: 1, createdAt: -1 });
VerificationCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
