import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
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

  @ApiPropertyOptional({ example: '/contacts' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  sourcePage?: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  @Equals(true, { message: 'Требуется согласие на обработку данных' })
  personalDataConsent!: boolean;
}

export class QueryContactRequestsDto {
  @ApiPropertyOptional({ enum: ['NEW', 'IN_PROGRESS', 'DONE'] })
  @IsOptional()
  @IsIn(['NEW', 'IN_PROGRESS', 'DONE'])
  status?: 'NEW' | 'IN_PROGRESS' | 'DONE';
}

export class UpdateContactRequestDto {
  @ApiPropertyOptional({ enum: ['NEW', 'IN_PROGRESS', 'DONE'] })
  @IsOptional()
  @IsIn(['NEW', 'IN_PROGRESS', 'DONE'])
  status?: 'NEW' | 'IN_PROGRESS' | 'DONE';

  @ApiPropertyOptional({ example: 'Перезвонили, ждём подтверждения' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}
