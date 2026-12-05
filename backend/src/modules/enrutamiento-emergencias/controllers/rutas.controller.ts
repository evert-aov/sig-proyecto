import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CalcularRutaDto } from '../dtos/calcular-ruta.dto';
import { RutasService } from '../services/rutas.service';

@ApiTags('Enrutamiento Peatonal (pgRouting)')
@Controller('rutas')
export class RutasController {
  constructor(private readonly rutasService: RutasService) {}

  @Get()
  @ApiOperation({ summary: 'Calcular ruta peatonal más corta y detectar extintores/centros médicos cercanos' })
  calcular(@Query() dto: CalcularRutaDto) {
    return this.rutasService.calcular(dto);
  }
}
