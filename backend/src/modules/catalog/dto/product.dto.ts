import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsBoolean,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  PRODUCT_STATUSES,
  type ProductStatus,
} from '../schemas/product.schema';

const IMAGE_PATTERN = /^(https?:\/\/\S+|\/uploads\/\S+)$/;

export class ProductAttributeDto {
  @ApiProperty({ example: 'frame_size' })
  @IsString()
  @MaxLength(64)
  key!: string;

  @ApiProperty({ example: 'M' })
  @IsString()
  @MaxLength(120)
  value!: string;
}

export class ProductVariantAttributeDto {
  @ApiProperty({ example: 'razmer_ramy' })
  @IsString()
  @MaxLength(64)
  key!: string;

  @ApiProperty({ example: ['S', 'M'] })
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  values!: string[];
}

export class ProductVariantPriceDto {
  @ApiProperty({ example: 'frame_size' })
  @IsString()
  @MaxLength(64)
  key!: string;

  @ApiProperty({ example: 'S' })
  @IsString()
  @MaxLength(120)
  value!: string;

  @ApiProperty({ example: 29900, description: 'Фиксированная цена, ₽' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price!: number;
}

export class ProductCharacteristicDto {
  @ApiProperty({ example: 'Материал' })
  @IsString()
  @MaxLength(120)
  key!: string;

  @ApiProperty({ example: 'Карбон' })
  @IsString()
  @MaxLength(500)
  value!: string;
}

export class CreateProductDto {
  @ApiProperty({ example: 'Кожаная сумка' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  shortDescription?: string;

  @ApiProperty({ example: 4990, description: 'Цена в рублях' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price!: number;

  @ApiPropertyOptional({ example: 10, description: 'Скидка, %' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 0 })
  @Min(0)
  @Max(100)
  discountPercent?: number;

  @ApiPropertyOptional({
    example: 5,
    description: 'Скидка по карте лояльности, %',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 0 })
  @Min(0)
  @Max(100)
  loyaltyDiscountPercent?: number;

  @ApiProperty({ example: 12 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock!: number;

  @ApiProperty()
  @IsMongoId()
  categoryId!: string;

  @ApiProperty()
  @IsMongoId()
  subcategoryId!: string;

  @ApiPropertyOptional({ enum: Object.values(PRODUCT_STATUSES) })
  @IsOptional()
  @IsIn(Object.values(PRODUCT_STATUSES))
  status?: ProductStatus;

  @ApiPropertyOptional({ default: false, description: 'Метка «Новинка»' })
  @IsOptional()
  @IsBoolean()
  isNew?: boolean;

  @ApiPropertyOptional({ default: false, description: 'Метка «Хит»' })
  @IsOptional()
  @IsBoolean()
  isHit?: boolean;

  @ApiPropertyOptional({ default: false, description: 'Метка «Распродажа»' })
  @IsOptional()
  @IsBoolean()
  isSale?: boolean;

  @ApiPropertyOptional({ description: 'Гарантийный талон в комплекте' })
  @IsOptional()
  @IsBoolean()
  includesWarrantyCard?: boolean;

  @ApiPropertyOptional({ description: 'Инструкция в комплекте' })
  @IsOptional()
  @IsBoolean()
  includesManual?: boolean;

  @ApiPropertyOptional({ description: 'PDF-инструкция: URL или /uploads/...' })
  @IsOptional()
  @Matches(IMAGE_PATTERN, {
    message: 'Документ должен быть URL или путём /uploads/...',
  })
  manualUrl?: string;

  @ApiPropertyOptional({ example: '2200000000026' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{1,64}$/, {
    message: 'Артикул: буквы, цифры, дефис и подчёркивание, до 64 символов',
  })
  sku?: string;

  @ApiPropertyOptional({ type: [ProductAttributeDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ProductAttributeDto)
  attributes?: ProductAttributeDto[];

  @ApiPropertyOptional({ type: [ProductVariantAttributeDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ProductVariantAttributeDto)
  variantAttributes?: ProductVariantAttributeDto[];

  @ApiPropertyOptional({ type: [ProductVariantPriceDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ProductVariantPriceDto)
  variantPrices?: ProductVariantPriceDto[];

  @ApiPropertyOptional({ type: [ProductCharacteristicDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ProductCharacteristicDto)
  characteristics?: ProductCharacteristicDto[];

  @ApiPropertyOptional({ type: [String], description: 'Ссылки на изображения' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @Matches(IMAGE_PATTERN, {
    each: true,
    message: 'Изображение должно быть URL или путём /uploads/...',
  })
  images?: string[];
}

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @ApiPropertyOptional({ enum: Object.values(PRODUCT_STATUSES) })
  @IsOptional()
  @IsIn(Object.values(PRODUCT_STATUSES))
  status?: ProductStatus;
}
