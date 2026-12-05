import { Module } from '@nestjs/common';
import { RutasController } from './controllers/rutas.controller';
import { RutasRepository } from './repositories/rutas.repository';
import { RutasService } from './services/rutas.service';

@Module({
  controllers: [RutasController],
  providers: [RutasService, RutasRepository],
  exports: [RutasService],
})
export class EnrutamientoEmergenciasModule {}
