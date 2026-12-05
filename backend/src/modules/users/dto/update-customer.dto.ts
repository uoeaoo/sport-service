import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateCustomerDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  firstName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  lastName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  middleName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^\+?[0-9()\-\s]{7,20}$/, { message: 'Некорректный номер телефона' })
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryAddress?: string;

  @ApiPropertyOptional({ description: 'Участие в программе лояльности' })
  @IsOptional()
  @IsBoolean()
  loyaltyMember?: boolean;

  @ApiPropertyOptional({
    description: 'Номер карты лояльности (задаётся вручную)',
  })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  loyaltyCardNumber?: string;

  @ApiPropertyOptional({ description: 'Карта лояльности из справочника' })
  @IsOptional()
  @IsMongoId()
  loyaltyCardId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
