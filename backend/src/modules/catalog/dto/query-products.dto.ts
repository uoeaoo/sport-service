import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import {
  PRODUCT_STATUSES,
  type ProductStatus,
} from '../schemas/product.schema';

export const PRODUCT_SORTS = [
  'new',
  'price_asc',
  'price_desc',
  'name',
  'popular',
] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export class QueryProductsDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  subcategoryId?: string;

  @ApiPropertyOptional({ description: 'Поиск по названию и описанию' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: Object.values(PRODUCT_STATUSES) })
  @IsOptional()
  @IsIn(Object.values(PRODUCT_STATUSES))
  status?: ProductStatus;

  @ApiPropertyOptional({ description: 'Минимальная цена, ₽' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ description: 'Максимальная цена, ₽' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ enum: ['only', 'without'], description: 'Только со скидкой или без' })
  @IsOptional()
  @IsIn(['only', 'without'])
  discount?: 'only' | 'without';

  @ApiPropertyOptional({ enum: PRODUCT_SORTS })
  @IsOptional()
  @IsIn(PRODUCT_SORTS)
  sort?: ProductSort;

  @ApiPropertyOptional({
    description: 'JSON-фильтры по параметрам: {"frame_size":["M","L"]}',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  filters?: string;
}
