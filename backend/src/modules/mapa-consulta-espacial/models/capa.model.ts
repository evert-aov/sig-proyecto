export type NombreCapa =
  | 'sedes'
  | 'edificios'
  | 'ambientes'
  | 'centros-internos'
  | 'puntos-interes'
  | 'areas'
  | 'vias';

export interface FiltroCapas {
  facultadId?: number;
  sedeCodigo?: string;
  categoria?: string;
  soloAccesible?: boolean;
}
