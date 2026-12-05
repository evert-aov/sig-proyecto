import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildTypeOrmOptions } from './config/typeorm.config';
import { SeguridadAutenticacionModule } from './modules/seguridad-autenticacion/seguridad-autenticacion.module';
import { MapaConsultaEspacialModule } from './modules/mapa-consulta-espacial/mapa-consulta-espacial.module';
import { EnrutamientoEmergenciasModule } from './modules/enrutamiento-emergencias/enrutamiento-emergencias.module';
import { AdministracionIntegridadEspacialModule } from './modules/administracion-integridad-espacial/administracion-integridad-espacial.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => buildTypeOrmOptions(),
    }),
    SeguridadAutenticacionModule,
    MapaConsultaEspacialModule,
    EnrutamientoEmergenciasModule,
    AdministracionIntegridadEspacialModule,
  ],
})
export class AppModule {}
