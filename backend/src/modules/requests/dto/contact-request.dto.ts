import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  REQUEST_SOURCES,
  type RequestSource,
} from '../schemas/contact-request.schema';

export class CreateContactRequestDto {
  @ApiProperty({ example: 'Иван' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: '+7 (999) 123-45-67' })
  @IsString()
  @MinLength(5)
  @MaxLength(30)
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;

  @ApiProperty({ enum: Object.values(REQUEST_SOURCES) })
  @IsIn(Object.values(REQUEST_SOURCES))
  source!: RequestSource;

  @ApiProperty({ example: true })
  @IsBoolean()
  @Equals(true, { message: 'Требуется согласие на обработку данных' })
  personalDataConsent!: boolean;
}

export class QueryContactRequestsDto {
  @ApiPropertyOptional({ enum: ['NEW', 'READ'] })
  @IsOptional()
  @IsIn(['NEW', 'READ'])
  status?: 'NEW' | 'READ';
}
