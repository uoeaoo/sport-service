import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const PASSWORD_RULES = {
  minLength: 8,
  maxLength: 72,
};

export class StaffLoginDto {
  @ApiProperty({ example: 'admin' })
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  login!: string;

  @ApiProperty({ example: 'admin12345' })
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password!: string;
}

export class CustomerRegisterDto {
  @ApiProperty({ example: 'client@example.com' })
  @IsEmail({}, { message: 'Некорректный email' })
  email!: string;

  @ApiProperty({ minLength: PASSWORD_RULES.minLength })
  @IsString()
  @MinLength(PASSWORD_RULES.minLength)
  @MaxLength(PASSWORD_RULES.maxLength)
  password!: string;

  @ApiProperty({ example: 'Иван' })
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  firstName!: string;

  @ApiProperty({ example: 'Иванов' })
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  lastName!: string;

  @ApiPropertyOptional({ example: 'Иванович' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  middleName?: string;

  @ApiProperty({ example: '+7 999 123-45-67' })
  @IsString()
  @Matches(/^\+?[0-9()\-\s]{7,20}$/, { message: 'Некорректный номер телефона' })
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryAddress?: string;

  @ApiProperty({
    example: true,
    description: 'Согласие на обработку персональных данных (обязательно)',
  })
  @IsBoolean()
  @Equals(true, {
    message:
      'Для регистрации требуется согласие на обработку персональных данных',
  })
  personalDataConsent!: boolean;
}

export class CustomerLoginDto {
  @ApiProperty()
  @IsEmail({}, { message: 'Некорректный email' })
  email!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password!: string;
}

export class RequestEmailCodeDto {
  @ApiProperty()
  @IsEmail({}, { message: 'Некорректный email' })
  email!: string;
}

export class VerifyEmailCodeDto {
  @ApiProperty()
  @IsEmail({}, { message: 'Некорректный email' })
  email!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'Код состоит из 6 цифр' })
  code!: string;
}

export class ForgotPasswordDto {
  @ApiProperty()
  @IsEmail({}, { message: 'Некорректный email' })
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(10)
  token!: string;

  @ApiProperty({ minLength: PASSWORD_RULES.minLength })
  @IsString()
  @MinLength(PASSWORD_RULES.minLength)
  @MaxLength(PASSWORD_RULES.maxLength)
  password!: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @MinLength(10)
  refreshToken!: string;
}
