import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const MAX_CONTENT_LENGTH = 200_000;

export class CreateLegalDocumentDto {
  @ApiProperty({ example: 'Политика конфиденциальности' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiProperty({
    description: 'HTML документа из rich-редактора',
    example: '<p>Текст политики</p>',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(MAX_CONTENT_LENGTH)
  content!: string;

  @ApiPropertyOptional({
    default: true,
    description: 'Показывать документ на витрине',
  })
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({
    description:
      'Документ, на который ссылается согласие на обработку ПДн (может быть только один)',
  })
  @IsOptional()
  @IsBoolean()
  isConsentDocument?: boolean;
}

export class UpdateLegalDocumentDto extends PartialType(
  CreateLegalDocumentDto,
) {}
