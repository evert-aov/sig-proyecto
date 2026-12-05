import { Module } from '@nestjs/common';
import { MapaConsultaEspacialModule } from '../mapa-consulta-espacial/mapa-consulta-espacial.module';
import { SeguridadAutenticacionModule } from '../seguridad-autenticacion/seguridad-autenticacion.module';
import { CentrosInternosController } from './controllers/centros-internos.controller';
import { EdificiosController } from './controllers/edificios.controller';
import { EspacialController } from './controllers/espacial.controller';
import { FotosController } from './controllers/fotos.controller';
import { CentrosInternosService } from './services/centros-internos.service';
import { EdificiosService } from './services/edificios.service';
import { EspacialService } from './services/espacial.service';
import { FotosService } from './services/fotos.service';
import { CentrosInternosRepository } from './repositories/centros-internos.repository';
import { EdificiosRepository } from './repositories/edificios.repository';
import { EspacialRepository } from './repositories/espacial.repository';
import { FotosRepository } from './repositories/fotos.repository';
import { LocalFotoStorage } from './storage/local-foto.storage';

@Module({
  imports: [SeguridadAutenticacionModule, MapaConsultaEspacialModule],
  controllers: [
    CentrosInternosController,
    EdificiosController,
    EspacialController,
    FotosController,
  ],
  providers: [
    CentrosInternosService,
    EdificiosService,
    EspacialService,
    FotosService,
    CentrosInternosRepository,
    EdificiosRepository,
    EspacialRepository,
    FotosRepository,
    LocalFotoStorage,
  ],
})
export class AdministracionIntegridadEspacialModule {}
