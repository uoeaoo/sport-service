import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  Equals,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  type OrderStatus,
  type PaymentStatus,
} from '../schemas/order.schema';

export class CreateOrderItemDto {
  @ApiProperty()
  @IsMongoId()
  productId!: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(999)
  quantity!: number;
}

export class CreateOrderDto {
  @ApiProperty({ type: [CreateOrderItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];

  @ApiProperty()
  @IsMongoId()
  paymentMethodId!: string;

  @ApiProperty()
  @IsMongoId()
  deliveryMethodId!: string;

  @ApiPropertyOptional({
    description: 'Обязателен, если метод доставки — не самовывоз',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryAddress?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;

  @ApiProperty({
    example: true,
    description: 'Согласие на обработку персональных данных (обязательно)',
  })
  @IsBoolean()
  @Equals(true, {
    message:
      'Для оформления заказа требуется согласие на обработку персональных данных',
  })
  personalDataConsent!: boolean;
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: Object.values(ORDER_STATUSES) })
  @IsIn(Object.values(ORDER_STATUSES))
  status!: OrderStatus;
}

export class UpdatePaymentStatusDto {
  @ApiProperty({ enum: Object.values(PAYMENT_STATUSES) })
  @IsIn(Object.values(PAYMENT_STATUSES))
  paymentStatus!: PaymentStatus;
}

export class QueryOrdersDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: Object.values(ORDER_STATUSES) })
  @IsOptional()
  @IsIn(Object.values(ORDER_STATUSES))
  status?: OrderStatus;

  @ApiPropertyOptional({ enum: Object.values(PAYMENT_STATUSES) })
  @IsOptional()
  @IsIn(Object.values(PAYMENT_STATUSES))
  paymentStatus?: PaymentStatus;

  @ApiPropertyOptional({
    description: 'Номер заказа, почта, телефон или имя клиента',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ description: 'Только заказы конкретного клиента' })
  @IsOptional()
  @IsMongoId()
  customerId?: string;
}

export class CreateDeliveryMethodDto {
  @ApiProperty({ example: 'Курьером по городу' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    default: false,
    description: 'Самовывоз — адрес не требуется',
  })
  @IsOptional()
  @IsBoolean()
  isPickup?: boolean;

  @ApiPropertyOptional({ default: 0, description: 'Стоимость, ₽' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateDeliveryMethodDto extends PartialType(
  CreateDeliveryMethodDto,
) {}

export class CreatePaymentMethodDto {
  @ApiProperty({ example: 'Оплата при получении' })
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
}

export class UpdatePaymentMethodDto extends PartialType(
  CreatePaymentMethodDto,
) {}
