import { Module } from '@nestjs/common';
import { EnrutamientoEmergenciasModule } from '../enrutamiento-emergencias/enrutamiento-emergencias.module';
import { MapaConsultaEspacialModule } from '../mapa-consulta-espacial/mapa-consulta-espacial.module';
import { AgenteGeminiController } from './controllers/agente-gemini.controller';
import { AgenteGeminiService } from './services/agente-gemini.service';

@Module({
  imports: [MapaConsultaEspacialModule, EnrutamientoEmergenciasModule],
  controllers: [AgenteGeminiController],
  providers: [AgenteGeminiService],
})
export class AsistenteIaModule {}
