# PostgreSQL 17 + PostGIS 3.5 + pgRouting 4.0 oficial para Railway (Root Directory: database)
FROM pgrouting/pgrouting:17-3.5-4.0

# Subdirectorio obligatorio en Railway para evitar conflicto con lost+found del Volume
ENV PGDATA=/var/lib/postgresql/data/pgdata
ENV POSTGRES_DB=sig_uagrm
ENV POSTGRES_USER=sig_admin

# Migraciones oficiales + snapshot completo verificado (se ejecutan después de 10_postgis.sh)
COPY migrations/001_extensions_and_schema.sql /docker-entrypoint-initdb.d/30_01_extensions_and_schema.sql
COPY migrations/002_triggers_and_rules.sql    /docker-entrypoint-initdb.d/30_02_triggers_and_rules.sql
COPY migrations/003_routing_and_functions.sql /docker-entrypoint-initdb.d/30_03_routing_and_functions.sql
COPY migrations/004_views.sql                 /docker-entrypoint-initdb.d/30_04_views.sql
COPY railway/05_data_snapshot.sql             /docker-entrypoint-initdb.d/30_05_data_snapshot.sql

EXPOSE 5432
