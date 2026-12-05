export interface EdificioResumenModel {
  id: number;
  codigo: string;
  nombre: string;
  alias: string[];
  uso: string;
  pisos: number;
  ascensor: boolean;
  descripcion: string | null;
  areaM2: number | null;
  sedeCodigo: string;
  lon: number | null;
  lat: number | null;
}
