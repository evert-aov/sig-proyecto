import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { FiltroCapasDto } from '../dtos/filtro-capas.dto';
import { CapasService } from '../services/capas.service';

@ApiTags('Capas GeoJSON')
@Controller('capas')
export class CapasController {
  constructor(private readonly capasService: CapasService) {}

  @Get(':capa')
  @ApiOperation({ summary: 'Obtener una capa vectorial en formato GeoJSON (EPSG:4326)' })
  @ApiParam({
    name: 'capa',
    enum: ['sedes', 'edificios', 'ambientes', 'centros-internos', 'puntos-interes', 'areas', 'vias'],
  })
  obtenerCapa(@Param('capa') capa: string, @Query() filtro: FiltroCapasDto) {
    return this.capasService.obtenerCapa(capa, filtro);
  }
}
