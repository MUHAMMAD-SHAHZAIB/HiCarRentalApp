import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'owner@hicarrental.com',
    description: 'Registered email address or phone number',
  })
  @IsString()
  @MinLength(3)
  identifier!: string;

  @ApiProperty({ example: 'StrongPass@123' })
  @IsString()
  @MinLength(8)
  password!: string;
}
