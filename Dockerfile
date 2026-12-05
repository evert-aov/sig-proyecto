# Multi-stage Dockerfile para desplegar SIG UAGRM (Frontend Angular + Backend NestJS) en Railway

# Stage 1: Compilar Frontend Angular
FROM node:24-slim AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Compilar Backend NestJS
FROM node:24-slim AS backend-build
WORKDIR /build/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build && npm prune --omit=dev

# Stage 3: Runtime ligero (NestJS sirviendo /api, /uploads/fotos y el SPA de Angular)
FROM node:24-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV UPLOAD_DIR=/data/uploads/fotos
ENV SEED_FOTOS_DIR=/app/seed_fotos
ENV FRONTEND_DIST_DIR=/app/public
ENV CORS_ORIGIN=*

COPY --from=backend-build /build/backend/package.json ./package.json
COPY --from=backend-build /build/backend/node_modules ./node_modules
COPY --from=backend-build /build/backend/dist ./dist
COPY --from=frontend-build /build/frontend/dist/sig-uagrm-frontend/browser ./public
COPY database/seed_fotos ./seed_fotos

EXPOSE 3000
CMD ["node", "dist/main"]
