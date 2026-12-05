import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class BuscarDto {
  @ApiProperty({ example: 'sistemas' })
  @IsString()
  @IsNotEmpty()
  q: string;
}
