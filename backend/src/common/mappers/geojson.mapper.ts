import { GeoJsonFeature, GeoJsonFeatureCollection, GeoJsonGeometry } from '../models/geojson.model';

export class GeoJsonMapper {
  static aFeature<TProps extends Record<string, unknown>>(
    id: string | number,
    geometry: GeoJsonGeometry,
    properties: TProps,
  ): GeoJsonFeature<TProps> {
    return {
      type: 'Feature',
      id,
      geometry,
      properties,
    };
  }

  static aFeatureCollection<TProps extends Record<string, unknown>>(
    features: GeoJsonFeature<TProps>[],
  ): GeoJsonFeatureCollection<TProps> {
    return {
      type: 'FeatureCollection',
      features,
    };
  }
}
