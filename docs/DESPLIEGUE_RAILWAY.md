# Guía de Despliegue en Railway — SIG UAGRM (Grupo 16)

El proyecto se despliega en **2 servicios dentro de un mismo proyecto de Railway** (desde tu repositorio de GitHub `evert-aov/sig-proyecto`):

1. **`sig-db`**: PostgreSQL 17 + **PostGIS 3.5** + **pgRouting** (imagen propia en `database/Dockerfile`, porque el Postgres estándar de Railway no incluye PostGIS ni pgRouting). Se inicializa automáticamente con tus **152 edificios, 25 Centros Internos, 2 extintores, 772 vías peatonales, 16 fotos y usuario admin**.
2. **`sig-app`**: Contenedor unificado (`Dockerfile` en la raíz) que compila y sirve el **Frontend Angular + Backend NestJS + `/uploads/fotos` + Swagger `/api/docs`** bajo **un solo dominio HTTPS** (sin problemas de CORS y con GPS móvil real funcionando).

---

## Paso 1 — Subir los cambios a GitHub

Antes de desplegar en Railway, haz commit y push de tu rama `main` a GitHub (`git@github.com:evert-aov/sig-proyecto.git`).

---

## Paso 2 — Crear el servicio `sig-db` (PostGIS + pgRouting)

1. En [Railway](https://railway.com), haz clic en **New Project → Deploy from GitHub repo** y selecciona `evert-aov/sig-proyecto`.
2. Renombra el servicio a **`sig-db`**.
3. En **Settings → Source → Root Directory**, escribe:
   ```text
   database
   ```
   *(Railway detectará automáticamente `database/Dockerfile`.)*
4. En **Variables**, agrega:
   - `POSTGRES_DB` = `sig_uagrm`
   - `POSTGRES_USER` = `sig_admin`
   - `POSTGRES_PASSWORD` = *(elige una contraseña segura, ej. `sig_uagrm_2026_prod`)*
5. **Agregar Volumen persistente** (para no perder cambios del panel admin al redesplegar):
   - Clic derecho en el servicio `sig-db` → **Add Volume** (o desde la pestaña del proyecto **+ Create → Volume** conectado a `sig-db`).
   - **Mount Path:** `/var/lib/postgresql/data`
   *(El `Dockerfile` ya configura `PGDATA=/var/lib/postgresql/data/pgdata` para evitar conflicto con `lost+found`.)*
6. Haz clic en **Deploy**. En el primer arranque ejecutará las 4 migraciones y cargará el snapshot completo (`05_data_snapshot.sql` + `armar_red()`). Verifica en los **Logs** que termine con `database system is ready to accept connections`.

---

## Paso 3 — Crear el servicio `sig-app` (Angular + NestJS + Fotos)

1. Dentro del **mismo proyecto de Railway**, haz clic en **+ Create → GitHub Repo** y selecciona nuevamente `evert-aov/sig-proyecto`.
2. Renombra el servicio a **`sig-app`**.
3. Deja **Root Directory** vacío (`/`). Railway usará automáticamente `Dockerfile` y `railway.json` de la raíz.
4. En **Variables**, agrega:
   - `DB_HOST` = `${{sig-db.RAILWAY_PRIVATE_DOMAIN}}`
   - `DB_PORT` = `5432`
   - `DB_USER` = `${{sig-db.POSTGRES_USER}}`
   - `DB_PASSWORD` = `${{sig-db.POSTGRES_PASSWORD}}`
   - `DB_NAME` = `${{sig-db.POSTGRES_DB}}`
   - `JWT_SECRET` = *(una cadena aleatoria larga, ej. 32+ caracteres)*
   - `JWT_EXPIRES_IN` = `12h`
   - `UPLOAD_DIR` = `/data/uploads/fotos`
   - `CORS_ORIGIN` = `*`
5. *(Opcional recomendado)* **Agregar Volumen para fotos** en `sig-app`:
   - **Mount Path:** `/data/uploads`
   - En cada arranque, el backend copia automáticamente las 16 fotos semilla desde `/app/seed_fotos` si aún no existen, y conserva cualquier foto nueva que subas desde `/admin`.
6. En **Settings → Networking → Public Networking**, haz clic en **Generate Domain** (te dará un enlace `https://sig-app-production-xxxx.up.railway.app` apuntando al puerto `3000`).
7. Haz clic en **Deploy**.

---

## Paso 4 — Verificación rápida

Una vez desplegado, abre tu dominio HTTPS de Railway y comprueba:
- `https://<tu-dominio>/api/health` → `{"status":"ok","service":"sig-uagrm-backend"}`
- `https://<tu-dominio>/api/docs` → Documentación Swagger
- `https://<tu-dominio>/` → Mapa interactivo con **25 Centros Internos**, **152 edificios**, **772 vías**, vista **Solo UAGRM**, **Vista 3D**, rutas **CU → Campus** y **16 fotografías**.
- `https://<tu-dominio>/admin` → Login con `admin@uagrm.edu.bo` / `AdminSIG2026!`.
