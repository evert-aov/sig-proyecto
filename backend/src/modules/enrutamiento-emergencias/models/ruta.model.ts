import { GeoJsonFeatureCollection, GeoJsonGeometry } from '../../../common/models/geojson.model';

export interface TramoRutaModel {
  codigo: string;
  nombre: string;
  superficie: string | null;
  techado: boolean;
  accesible: boolean;
  longitud_m: number;
}

export interface RutaCalculadaModel {
  encontrada: boolean;
  mensaje?: string;
  solo_accesible?: boolean;
  radio_m?: number;
  nodo_inicio?: number;
  nodo_fin?: number;
  distancia_m?: number;
  tiempo_estimado_min?: number;
  ruta_geojson?: {
    type: 'Feature';
    geometry: GeoJsonGeometry;
    properties: Record<string, unknown>;
  };
  tramos?: TramoRutaModel[];
  elementos_cercanos?: GeoJsonFeatureCollection;
}
