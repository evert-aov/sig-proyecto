import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { loadEnvConfig } from '../../config/env.config';
import { AuthController } from './controllers/auth.controller';
import { UsuariosRepository } from './repositories/usuarios.repository';
import { AuthService } from './services/auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      useFactory: () => {
        const env = loadEnvConfig();
        return {
          secret: env.jwtSecret,
          signOptions: { expiresIn: env.jwtExpiresIn as never },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, UsuariosRepository, JwtStrategy, JwtAuthGuard],
  exports: [JwtAuthGuard, PassportModule],
})
export class SeguridadAutenticacionModule {}
