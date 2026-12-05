import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { FiltroCentrosDto } from '../dtos/filtro-centros.dto';
import { ConsultaCentrosService } from '../services/consulta-centros.service';

@ApiTags('Centros Internos (Grupo 16)')
@Controller('centros-internos')
export class ConsultaCentrosController {
  constructor(private readonly consultaCentrosService: ConsultaCentrosService) {}

  @Get()
  @ApiOperation({
    operationId: 'CentrosInternosController_listar',
    summary: 'Listar Centros Internos filtrados por facultad, sede o accesibilidad',
  })
  listar(@Query() filtro: FiltroCentrosDto) {
    return this.consultaCentrosService.listar(filtro);
  }

  @Get(':codigo')
  @ApiOperation({
    operationId: 'CentrosInternosController_obtenerPorCodigo',
    summary: 'Obtener ficha completa y fotos de un Centro Interno por código',
  })
  obtenerPorCodigo(@Param('codigo') codigo: string) {
    return this.consultaCentrosService.obtenerPorCodigo(codigo);
  }
}
