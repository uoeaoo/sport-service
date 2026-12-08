import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class DeliveryOptionDto {
  @ApiProperty({ example: 'Курьером' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: 'От 2 до 5 дней' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  time?: string;

  @ApiPropertyOptional({ example: 1500, description: 'Стоимость, ₽' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  cost?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class PickupPointDto {
  @ApiProperty({ example: 'Магазин на Карла Маркса' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  @ApiProperty({ example: 'Санкт-Петербург, ул. Карла Маркса, 213' })
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  address!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  schedule?: string;
}

export class CreateDeliveryRegionDto {
  @ApiProperty({ example: 'Москва и МО' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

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

  @ApiPropertyOptional({ type: [DeliveryOptionDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => DeliveryOptionDto)
  options?: DeliveryOptionDto[];

  @ApiPropertyOptional({ type: [PickupPointDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => PickupPointDto)
  pickupPoints?: PickupPointDto[];
}

export class UpdateDeliveryRegionDto extends PartialType(
  CreateDeliveryRegionDto,
) {}
