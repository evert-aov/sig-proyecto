import { Injectable, signal } from '@angular/core';

export interface CoordenadaUsuario {
  lon: number;
  lat: number;
  precisionM: number | null;
  simulada: boolean;
}

// Ubicación por defecto: Entrada Oeste Ciudad Universitaria UAGRM
export const COORDENADA_UAGRM_DEFAULT: CoordenadaUsuario = {
  lon: -63.1966,
  lat: -17.7762,
  precisionM: 5,
  simulada: true,
};

export interface ResultadoGpsCaptura {
  ok: boolean;
  lon?: number;
  lat?: number;
  precisionM?: number;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class GeolocationService {
  readonly posicion = signal<CoordenadaUsuario>(COORDENADA_UAGRM_DEFAULT);
  readonly error = signal<string | null>(null);
  readonly cargando = signal(false);

  solicitarUbicacionReal(): Promise<CoordenadaUsuario> {
    if (!('geolocation' in navigator)) {
      this.error.set('El navegador no soporta geolocalización. Usando punto de Campus UAGRM.');
      return Promise.resolve(this.posicion());
    }

    this.cargando.set(true);
    this.error.set(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coord: CoordenadaUsuario = {
            lon: pos.coords.longitude,
            lat: pos.coords.latitude,
            precisionM: Math.round(pos.coords.accuracy),
            simulada: false,
          };
          this.posicion.set(coord);
          this.cargando.set(false);
          resolve(coord);
        },
        (err) => {
          this.error.set(`No se pudo obtener GPS (${err.message}). Usando ubicación simulada UAGRM.`);
          this.cargando.set(false);
          resolve(this.posicion());
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 },
      );
    });
  }

  /**
   * Captura fresca de alta precisión para levantamiento de campo (sin usar caché ni respaldo simulado).
   */
  capturarUbicacionCampo(): Promise<ResultadoGpsCaptura> {
    if (!('geolocation' in navigator)) {
      return Promise.resolve({
        ok: false,
        error: 'Este navegador no soporta geolocalización GPS.',
      });
    }

    this.cargando.set(true);
    this.error.set(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lon = Number(pos.coords.longitude.toFixed(6));
          const lat = Number(pos.coords.latitude.toFixed(6));
          const precisionM = Math.round(pos.coords.accuracy);
          this.posicion.set({ lon, lat, precisionM, simulada: false });
          this.cargando.set(false);
          resolve({ ok: true, lon, lat, precisionM });
        },
        (err) => {
          this.cargando.set(false);
          const detalle =
            err.code === err.PERMISSION_DENIED
              ? 'Permiso de ubicación denegado. Habilita el GPS en el navegador.'
              : err.code === err.TIMEOUT
                ? 'Se agotó el tiempo esperando señal GPS. Intenta en un lugar más abierto o ajusta en el mapa.'
                : `No se pudo obtener señal GPS (${err.message}).`;
          this.error.set(detalle);
          resolve({ ok: false, error: detalle });
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
      );
    });
  }
}
