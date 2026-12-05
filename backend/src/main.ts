import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import type { NextFunction, Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from './app.module';
import { loadEnvConfig } from './config/env.config';
import { GlobalHttpExceptionFilter } from './common/filters/http-exception.filter';

function sincronizarFotosSemilla(seedDir: string, targetDir: string): void {
  if (!fs.existsSync(seedDir)) return;
  const copiar = (src: string, dst: string): void => {
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const srcPath = path.join(src, entry.name);
      const dstPath = path.join(dst, entry.name);
      if (entry.isDirectory()) {
        fs.mkdirSync(dstPath, { recursive: true });
        copiar(srcPath, dstPath);
      } else if (!fs.existsSync(dstPath)) {
        fs.mkdirSync(path.dirname(dstPath), { recursive: true });
        fs.copyFileSync(srcPath, dstPath);
      }
    }
  };
  copiar(seedDir, targetDir);
}

async function bootstrap(): Promise<void> {
  const env = loadEnvConfig();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.setGlobalPrefix('api');
  app.use(compression());

  app.enableCors({
    origin: env.corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new GlobalHttpExceptionFilter());

  const uploadAbsDir = path.resolve(process.cwd(), env.uploadDir);
  fs.mkdirSync(uploadAbsDir, { recursive: true });
  if (env.seedFotosDir) {
    sincronizarFotosSemilla(path.resolve(process.cwd(), env.seedFotosDir), uploadAbsDir);
  }
  app.useStaticAssets(uploadAbsDir, { prefix: '/uploads/fotos/' });

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', service: 'sig-uagrm-backend' });
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('API SIG UAGRM 2026-2 — Centros Internos (Grupo 16)')
    .setDescription(
      'API REST geoespacial para capas GeoJSON, catálogo facultativo, rutas peatonales pgRouting y consultas PostGIS.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const swaggerDoc = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDoc);

  if (env.frontendDistDir) {
    const frontendAbsDir = path.resolve(process.cwd(), env.frontendDistDir);
    const indexHtml = path.join(frontendAbsDir, 'index.html');
    if (fs.existsSync(indexHtml)) {
      app.useStaticAssets(frontendAbsDir);
      expressApp.use((req: Request, res: Response, next: NextFunction) => {
        if (
          req.method !== 'GET' ||
          req.path.startsWith('/api') ||
          req.path.startsWith('/uploads')
        ) {
          next();
          return;
        }
        res.sendFile(indexHtml);
      });
    }
  }

  await app.listen(env.port, '0.0.0.0');
  console.log(`SIG UAGRM escuchando en http://0.0.0.0:${env.port}/api`);
  console.log(`Swagger Docs disponible en http://0.0.0.0:${env.port}/api/docs`);
}

void bootstrap();
