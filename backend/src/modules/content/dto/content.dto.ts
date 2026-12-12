import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  PROMOTION_TARGET_TYPES,
  type PromotionTargetType,
} from '../schemas/promotion.schema';

const IMAGE_PATTERN = /^(https?:\/\/\S+|\/uploads\/\S+)$/;

export class CreateArticleDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  content!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  shortDescription?: string;

  @ApiPropertyOptional({ description: 'Обложка: URL или путь /uploads/...' })
  @IsOptional()
  @Matches(IMAGE_PATTERN, {
    message: 'Обложка должна быть URL или путём /uploads/...',
  })
  coverUrl?: string;

  @ApiPropertyOptional({ description: 'Превью для карточки блога' })
  @IsOptional()
  @IsString()
  @Matches(IMAGE_PATTERN, {
    message: 'Превью должно быть URL или путём /uploads/...',
  })
  previewImageUrl?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({ type: [String], description: 'Рекомендуемые товары' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsMongoId({ each: true })
  recommendedProductIds?: string[];
}

export class UpdateArticleDto extends PartialType(CreateArticleDto) {}

export class PromotionTargetDto {
  @ApiProperty({ enum: Object.values(PROMOTION_TARGET_TYPES) })
  @IsIn(Object.values(PROMOTION_TARGET_TYPES))
  type!: PromotionTargetType;

  @ApiProperty({ description: 'id категории, подкатегории или товара' })
  @IsMongoId()
  refId!: string;
}

export class CreatePromotionDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  text!: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  @IsDateString()
  startsAt!: string;

  @ApiProperty({ example: '2026-02-01T00:00:00.000Z' })
  @IsDateString()
  endsAt!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ type: [PromotionTargetDto] })
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => PromotionTargetDto)
  targets!: PromotionTargetDto[];

  @ApiPropertyOptional({ description: 'Картинка акции: URL или /uploads/...' })
  @IsOptional()
  @Matches(IMAGE_PATTERN, {
    message: 'Картинка должна быть URL или путём /uploads/...',
  })
  imageUrl?: string;
}

export class UpdatePromotionDto extends PartialType(CreatePromotionDto) {}
