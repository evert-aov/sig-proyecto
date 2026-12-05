import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { BuscarDto } from '../dtos/buscar.dto';
import { BusquedaService } from '../services/busqueda.service';

@ApiTags('Búsqueda')
@Controller('buscar')
export class BusquedaController {
  constructor(private readonly busquedaService: BusquedaService) {}

  @Get()
  @ApiOperation({ summary: 'Buscar ambientes, centros internos y edificios sin distinguir tildes' })
  buscar(@Query() dto: BuscarDto) {
    return this.busquedaService.buscar(dto.q);
  }
}
