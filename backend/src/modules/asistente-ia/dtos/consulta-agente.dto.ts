import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class HistorialMensajeDto {
  @IsIn(['user', 'model'])
  rol!: 'user' | 'model';

  @IsString()
  @MaxLength(4000)
  texto!: string;
}

export class OrigenContextoDto {
  @Type(() => Number)
  @IsNumber()
  lon!: number;

  @Type(() => Number)
  @IsNumber()
  lat!: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  etiqueta?: string;
}

export class ConsultaAgenteDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1500)
  mensaje!: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => HistorialMensajeDto)
  historial?: HistorialMensajeDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => OrigenContextoDto)
  origen?: OrigenContextoDto;
}
