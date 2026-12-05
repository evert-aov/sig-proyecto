# PostgreSQL 17 + PostGIS 3.5 + pgRouting para Railway (Root Directory: database)
FROM postgis/postgis:17-3.5

RUN apt-get update \
  && apt-get install -y --no-install-recommends postgresql-17-pgrouting \
  && rm -rf /var/lib/apt/lists/*

# Subdirectorio obligatorio en Railway para evitar conflicto con lost+found del Volume
ENV PGDATA=/var/lib/postgresql/data/pgdata
ENV POSTGRES_DB=sig_uagrm
ENV POSTGRES_USER=sig_admin

# Migraciones oficiales + snapshot completo verificado (152 edificios, 25 centros, 772 vías, 16 fotos)
COPY migrations/001_extensions_and_schema.sql /docker-entrypoint-initdb.d/01_extensions_and_schema.sql
COPY migrations/002_triggers_and_rules.sql    /docker-entrypoint-initdb.d/02_triggers_and_rules.sql
COPY migrations/003_routing_and_functions.sql /docker-entrypoint-initdb.d/03_routing_and_functions.sql
COPY migrations/004_views.sql                 /docker-entrypoint-initdb.d/04_views.sql
COPY railway/05_data_snapshot.sql             /docker-entrypoint-initdb.d/05_data_snapshot.sql

EXPOSE 5432
