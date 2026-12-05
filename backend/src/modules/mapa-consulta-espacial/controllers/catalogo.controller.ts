import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogoService } from '../services/catalogo.service';

@ApiTags('Catálogo y Leyenda')
@Controller('catalogo')
export class CatalogoController {
  constructor(private readonly catalogoService: CatalogoService) {}

  @Get('leyenda')
  @ApiOperation({ summary: 'Obtener leyenda oficial unificada (v_leyenda)' })
  leyenda() {
    return this.catalogoService.obtenerLeyenda();
  }

  @Get('facultades')
  @ApiOperation({ summary: 'Listar las 18 facultades de la UAGRM y cantidad de Centros Internos' })
  facultades() {
    return this.catalogoService.obtenerFacultades();
  }

  @Get('sedes')
  @ApiOperation({ summary: 'Listar sedes universitarias con superficie en m²' })
  sedes() {
    return this.catalogoService.obtenerSedes();
  }

  @Get('edificios')
  @ApiOperation({ summary: 'Listar edificios y módulos con pisos, ascensor y centroide' })
  edificios() {
    return this.catalogoService.obtenerEdificios();
  }

  @Get('unidades-centro')
  @ApiOperation({ summary: 'Listar unidades organizacionales de Centros Internos' })
  unidadesCentro() {
    return this.catalogoService.obtenerUnidadesCentro();
  }
}
