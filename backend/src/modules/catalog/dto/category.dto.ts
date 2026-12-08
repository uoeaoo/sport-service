import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const IMAGE_PATTERN = /^(https?:\/\/\S+|\/uploads\/\S+)$/;

export class CategoryAttributeDto {
  @ApiPropertyOptional({
    example: 'frame_size',
    description: 'Латиница, если не задано — из названия',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  key?: string;

  @ApiProperty({ example: 'Размер рамы' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  label!: string;

  @ApiProperty({ example: ['S', 'M', 'L'] })
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  values!: string[];

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isMain?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isFilterable?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  affectsPrice?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateCategoryAttributesDto {
  @ApiProperty({ type: [CategoryAttributeDto] })
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => CategoryAttributeDto)
  attributes!: CategoryAttributeDto[];
}

export class CreateCategoryDto {
  @ApiProperty({ example: 'Сумки' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({
    description: 'Превью категории: URL или /uploads/...',
  })
  @IsOptional()
  @Matches(IMAGE_PATTERN, {
    message: 'Превью должно быть URL или путём /uploads/...',
  })
  previewImage?: string;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}

export class CreateSubcategoryDto {
  @ApiProperty({ example: 'Рюкзаки' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateSubcategoryDto extends PartialType(CreateSubcategoryDto) {}
