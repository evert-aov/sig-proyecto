export type GeoJsonGeometry =
  | { type: 'Point'; coordinates: [number, number] }
  | { type: 'LineString'; coordinates: [number, number][] }
  | { type: 'MultiPolygon'; coordinates: [number, number][][][] }
  | { type: 'Polygon'; coordinates: [number, number][][] };

export interface GeoJsonFeature<TProps = Record<string, unknown>> {
  type: 'Feature';
  id?: string | number;
  geometry: GeoJsonGeometry;
  properties: TProps;
}

export interface GeoJsonFeatureCollection<TProps = Record<string, unknown>> {
  type: 'FeatureCollection';
  features: GeoJsonFeature<TProps>[];
}
