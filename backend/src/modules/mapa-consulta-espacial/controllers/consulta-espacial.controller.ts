import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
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

  @Get('centros-estadisticas')
  @ApiOperation({
    summary: 'Cantidad total de Centros Internos en el sistema y desglose por facultad y sede',
  })
  estadisticasCentros() {
    return this.consultaEspacialService.obtenerEstadisticasCentros();
  }

  @Get('centros-en-rango')
  @ApiOperation({
    summary: 'Consulta espacial ST_DWithin de Centros Internos dentro de un rango en metros',
  })
  @ApiQuery({ name: 'lon', type: Number, required: true, example: -63.1955 })
  @ApiQuery({ name: 'lat', type: Number, required: true, example: -17.7758 })
  @ApiQuery({ name: 'radioM', type: Number, required: false, example: 250 })
  centrosEnRango(
    @Query('lon') lon: string,
    @Query('lat') lat: string,
    @Query('radioM') radioM?: string,
  ) {
    return this.consultaEspacialService.obtenerCentrosEnRango(
      Number(lon),
      Number(lat),
      radioM ? Number(radioM) : 200,
    );
  }

  @Get('centros-en-rango-facultad/:facultadId')
  @ApiOperation({
    summary: 'Cantidad y listado de Centros Internos dentro de un rango en metros a partir de una facultad',
  })
  @ApiQuery({ name: 'radioM', type: Number, required: false, example: 300 })
  centrosEnRangoFacultad(
    @Param('facultadId', ParseIntPipe) facultadId: number,
    @Query('radioM') radioM?: string,
  ) {
    return this.consultaEspacialService.obtenerCentrosEnRangoDesdeFacultad(
      facultadId,
      radioM ? Number(radioM) : 200,
    );
  }
}
