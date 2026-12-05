import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@uagrm.edu.bo' })
  @IsEmail()
  correo: string;

  @ApiProperty({ example: 'AdminSIG2026!' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
