import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Ali Khan', minLength: 2, maxLength: 100 })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName!: string;

  @ApiProperty({ example: 'owner@hicarrental.com' })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ example: '+923001234567' })
  @IsOptional()
  @IsString()
  @MinLength(7)
  @MaxLength(20)
  phone?: string;

  @ApiProperty({ example: 'StrongPass@123', minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;

  @ApiProperty({
    enum: ['OWNER', 'DRIVER'],
    example: 'OWNER',
    description: 'Registration role (OWNER creates a fleet tenant; DRIVER joins as marketplace driver)',
  })
  @IsIn(['OWNER', 'DRIVER'])
  role!: 'OWNER' | 'DRIVER';

  @ApiPropertyOptional({
    example: 'Khan Fleet Rentals',
    description: 'Required or used as workspace name when role is OWNER',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  companyName?: string;
}
