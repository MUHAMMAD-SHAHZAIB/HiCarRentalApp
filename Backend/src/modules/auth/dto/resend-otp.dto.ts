import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn } from 'class-validator';

export class ResendOtpDto {
  @ApiProperty({ example: 'owner@hicarrental.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    enum: ['EMAIL_VERIFICATION', 'PASSWORD_RESET'],
    example: 'EMAIL_VERIFICATION',
  })
  @IsIn(['EMAIL_VERIFICATION', 'PASSWORD_RESET'])
  purpose!: 'EMAIL_VERIFICATION' | 'PASSWORD_RESET';
}
