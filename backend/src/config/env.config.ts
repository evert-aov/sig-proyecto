export interface AppEnvConfig {
  port: number;
  databaseUrl?: string;
  dbHost: string;
  dbPort: number;
  dbUser: string;
  dbPassword: string;
  dbName: string;
  dbSsl: boolean;
  jwtSecret: string;
  jwtExpiresIn: string;
  uploadDir: string;
  seedFotosDir?: string;
  frontendDistDir?: string;
  corsOrigins: string[] | true;
}

export const loadEnvConfig = (): AppEnvConfig => {
  const rawCors = process.env.CORS_ORIGIN?.trim();
  const corsOrigins: string[] | true =
    rawCors === '*'
      ? true
      : (rawCors ?? 'http://localhost:4200,https://localhost:4200')
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean);

  return {
    port: Number(process.env.PORT ?? 3000),
    databaseUrl: process.env.DATABASE_URL?.trim() || undefined,
    dbHost: process.env.DB_HOST ?? process.env.PGHOST ?? '127.0.0.1',
    dbPort: Number(process.env.DB_PORT ?? process.env.PGPORT ?? 5433),
    dbUser: process.env.DB_USER ?? process.env.PGUSER ?? 'sig_admin',
    dbPassword: process.env.DB_PASSWORD ?? process.env.PGPASSWORD ?? 'sig_uagrm_2026',
    dbName: process.env.DB_NAME ?? process.env.PGDATABASE ?? 'sig_uagrm',
    dbSsl: (process.env.DB_SSL ?? 'false').toLowerCase() === 'true',
    jwtSecret: process.env.JWT_SECRET ?? 'sig_uagrm_centros_internos_2026_secret_key',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '12h',
    uploadDir: process.env.UPLOAD_DIR ?? '../uploads/fotos',
    seedFotosDir: process.env.SEED_FOTOS_DIR?.trim() || undefined,
    frontendDistDir: process.env.FRONTEND_DIST_DIR?.trim() || undefined,
    corsOrigins,
  };
};
