import { Module } from '@nestjs/common';
import { BusquedaController } from './controllers/busqueda.controller';
import { CapasController } from './controllers/capas.controller';
import { CatalogoController } from './controllers/catalogo.controller';
import { ConsultaCentrosController } from './controllers/consulta-centros.controller';
import { ConsultaEspacialController } from './controllers/consulta-espacial.controller';
import { BusquedaService } from './services/busqueda.service';
import { CapasService } from './services/capas.service';
import { CatalogoService } from './services/catalogo.service';
import { ConsultaCentrosService } from './services/consulta-centros.service';
import { ConsultaEspacialService } from './services/consulta-espacial.service';
import { BusquedaRepository } from './repositories/busqueda.repository';
import { CapasRepository } from './repositories/capas.repository';
import { CatalogoRepository } from './repositories/catalogo.repository';
import { ConsultaCentrosRepository } from './repositories/consulta-centros.repository';
import { ConsultaEspacialRepository } from './repositories/consulta-espacial.repository';

@Module({
  controllers: [
    BusquedaController,
    CapasController,
    CatalogoController,
    ConsultaCentrosController,
    ConsultaEspacialController,
  ],
  providers: [
    BusquedaService,
    CapasService,
    CatalogoService,
    ConsultaCentrosService,
    ConsultaEspacialService,
    BusquedaRepository,
    CapasRepository,
    CatalogoRepository,
    ConsultaCentrosRepository,
    ConsultaEspacialRepository,
  ],
  exports: [
    ConsultaCentrosRepository,
    ConsultaCentrosService,
    ConsultaEspacialService,
    CatalogoService,
  ],
})
export class MapaConsultaEspacialModule {}
