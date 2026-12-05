import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as path from 'path';
import { buildTypeOrmOptions } from './config/typeorm.config';
import { SeguridadAutenticacionModule } from './modules/seguridad-autenticacion/seguridad-autenticacion.module';
import { MapaConsultaEspacialModule } from './modules/mapa-consulta-espacial/mapa-consulta-espacial.module';
import { EnrutamientoEmergenciasModule } from './modules/enrutamiento-emergencias/enrutamiento-emergencias.module';
import { AdministracionIntegridadEspacialModule } from './modules/administracion-integridad-espacial/administracion-integridad-espacial.module';
import { AsistenteIaModule } from './modules/asistente-ia/asistente-ia.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        path.resolve(__dirname, '../.env'),
        path.resolve(process.cwd(), '.env'),
        path.resolve(process.cwd(), 'backend/.env'),
      ],
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => buildTypeOrmOptions(),
    }),
    SeguridadAutenticacionModule,
    MapaConsultaEspacialModule,
    EnrutamientoEmergenciasModule,
    AdministracionIntegridadEspacialModule,
    AsistenteIaModule,
  ],
})
export class AppModule {}
