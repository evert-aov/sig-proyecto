import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EspacialService } from '../services/espacial.service';

@ApiTags('Consultas Espaciales y QA')
@Controller('espacial')
export class EspacialController {
  constructor(private readonly espacialService: EspacialService) {}

  @Get('resumen')
  @ApiOperation({ summary: 'Resumen de superficies (m²) y longitudes (m) por sede' })
  resumen() {
    return this.espacialService.obtenerResumen();
  }

  @Get('qa')
  @ApiOperation({ summary: 'Control de calidad topológica (fuera de edificio, vías desconectadas, entradas)' })
  qa() {
    return this.espacialService.obtenerQaTopologica();
  }
}
