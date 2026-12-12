import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  BANNER_BUTTON_STYLES,
  type BannerButtonStyle,
} from '../schemas/banner.schema';
import { SOCIAL_ICONS, type SocialIcon } from '../schemas/site-settings.schema';

const HEX_COLOR = /^(?:#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})$/;
const OPTIONAL_HEX_COLOR = /^(?:#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})?$/;
const BADGE_BACKGROUND_COLOR =
  /^(?:#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6}|transparent)?$/;
const LINK = /^(?:\/(?!\/)[^\s]*|https?:\/\/[^\s]+)$/;
const IMAGE_URL = /^(?:https?:\/\/\S+|\/uploads\/\S+)$/;

export class BannerButtonDto {
  @ApiProperty({ example: 'Перейти в каталог' })
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  label!: string;

  @ApiProperty({ example: '/catalog' })
  @Matches(LINK, {
    message: 'Ссылка должна начинаться с / или быть http(s)-адресом',
  })
  href!: string;

  @ApiPropertyOptional({ enum: BANNER_BUTTON_STYLES, default: 'primary' })
  @IsOptional()
  @IsIn(BANNER_BUTTON_STYLES)
  style?: BannerButtonStyle;
}

export class CreateBannerDto {
  @ApiProperty({ example: 'Аксессуары Shimano' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitle?: string;

  @ApiProperty({ example: '/uploads/123.webp' })
  @Matches(IMAGE_URL, {
    message: 'Изображение должно быть URL или путём /uploads/...',
  })
  imageUrl!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  imageAlt?: string;

  @ApiPropertyOptional({ example: '#FFFFFF' })
  @IsOptional()
  @Matches(HEX_COLOR)
  textColor?: string;

  @ApiPropertyOptional({ example: 'Новинка' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  badgeText?: string;

  @ApiPropertyOptional({ example: '#FFFFFF' })
  @IsOptional()
  @Matches(HEX_COLOR)
  badgeTextColor?: string;

  @ApiPropertyOptional({
    example: '#2F6DB9',
    description: 'HEX или transparent',
  })
  @IsOptional()
  @Matches(BADGE_BACKGROUND_COLOR)
  badgeBackgroundColor?: string;

  @ApiPropertyOptional({ example: '#FFFFFF' })
  @IsOptional()
  @Matches(OPTIONAL_HEX_COLOR)
  badgeBorderColor?: string;

  @ApiPropertyOptional({ type: [BannerButtonDto], maxItems: 2 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(2)
  @ValidateNested({ each: true })
  @Type(() => BannerButtonDto)
  buttons?: BannerButtonDto[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateBannerDto extends PartialType(CreateBannerDto) {}

export class CreateFaqItemDto {
  @ApiProperty({ example: 'Можно ли оформить рассрочку?' })
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  question!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  answer!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateFaqItemDto extends PartialType(CreateFaqItemDto) {}

export class ContactItemDto {
  @ApiPropertyOptional({ example: 'Офис' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  label?: string;

  @ApiProperty({ example: '+7 (812) 44-88-06' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  value!: string;
}

export class AddressItemDto {
  @ApiPropertyOptional({ example: 'Магазин' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  label?: string;

  @ApiProperty({ example: ['Санкт-Петербург,', 'ул. Карла Маркса, 213'] })
  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  lines!: string[];
}

export class SocialItemDto {
  @ApiProperty({ enum: SOCIAL_ICONS })
  @IsIn(SOCIAL_ICONS)
  icon!: SocialIcon;

  @ApiProperty({ example: 'https://t.me/sportservice' })
  @Matches(LINK, { message: 'Ссылка должна быть http(s)-адресом' })
  url!: string;
}

export class UpdateSiteSettingsDto {
  @ApiPropertyOptional({ type: [ContactItemDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ContactItemDto)
  phones?: ContactItemDto[];

  @ApiPropertyOptional({ type: [ContactItemDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ContactItemDto)
  emails?: ContactItemDto[];

  @ApiPropertyOptional({ type: [AddressItemDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => AddressItemDto)
  addresses?: AddressItemDto[];

  @ApiPropertyOptional({ type: [ContactItemDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ContactItemDto)
  schedule?: ContactItemDto[];

  @ApiPropertyOptional({ description: 'Адрес для карты на странице контактов' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  mapAddress?: string;

  @ApiPropertyOptional({ type: [SocialItemDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => SocialItemDto)
  socials?: SocialItemDto[];
}
