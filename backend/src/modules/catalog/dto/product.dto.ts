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
} from 'class-validator';
import {
  PRODUCT_STATUSES,
  type ProductStatus,
} from '../schemas/product.schema';

const IMAGE_PATTERN = /^(https?:\/\/\S+|\/uploads\/\S+)$/;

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
