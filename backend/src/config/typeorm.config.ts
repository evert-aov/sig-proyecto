import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import {
  AmbienteEntity,
  AreaEntity,
  EdificioEntity,
  FotoEntity,
  GrupoEntity,
  PuntoInteresEntity,
  SedeEntity,
  TipoAmbienteEntity,
  TipoAreaEntity,
  TipoPuntoEntity,
  TipoViaEntity,
  UnidadEntity,
  UsuarioAppEntity,
  ViaEntity,
} from '../common/entities/sig.entities';
import { loadEnvConfig } from './env.config';

export const buildTypeOrmOptions = (): TypeOrmModuleOptions => {
  const env = loadEnvConfig();
  const baseConnection = env.databaseUrl
    ? { url: env.databaseUrl }
    : {
        host: env.dbHost,
        port: env.dbPort,
        username: env.dbUser,
        password: env.dbPassword,
        database: env.dbName,
      };

  return {
    type: 'postgres',
    ...baseConnection,
    ...(env.dbSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    synchronize: false,
    logging: false,
    entities: [
      GrupoEntity,
      SedeEntity,
      UnidadEntity,
      TipoAmbienteEntity,
      TipoPuntoEntity,
      TipoAreaEntity,
      TipoViaEntity,
      EdificioEntity,
      AmbienteEntity,
      PuntoInteresEntity,
      AreaEntity,
      ViaEntity,
      FotoEntity,
      UsuarioAppEntity,
    ],
  };
};
