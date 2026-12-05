import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ConsultaEspacialService } from '../services/consulta-espacial.service';

@ApiTags('Consultas Espaciales y QA')
@Controller('espacial')
export class ConsultaEspacialController {
  constructor(private readonly consultaEspacialService: ConsultaEspacialService) {}

  @Get('dentro-de-sede/:sedeCodigo')
  @ApiOperation({
    operationId: 'EspacialController_dentroDeSede',
    summary: 'Consulta espacial ST_Contains de ambientes dentro de una sede',
  })
  dentroDeSede(@Param('sedeCodigo') sedeCodigo: string) {
    return this.consultaEspacialService.obtenerAmbientesEnSede(sedeCodigo);
  }
}
