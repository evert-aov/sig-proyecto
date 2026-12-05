import { Injectable } from '@angular/core';
import * as turf from '@turf/turf';
import { GeoJsonFeature } from '../models/sig.models';

@Injectable({ providedIn: 'root' })
export class TurfSpatialService {
  crearBufferCorredor(rutaFeature: GeoJsonFeature, radioM: number): GeoJsonFeature | null {
    if (rutaFeature.geometry.type !== 'LineString') {
      return null;
    }
    const line = turf.lineString(rutaFeature.geometry.coordinates);
    const buffered = turf.buffer(line, radioM, { units: 'meters' });
    if (!buffered) return null;
    return buffered as unknown as GeoJsonFeature;
  }

  crearCirculoRango(lon: number, lat: number, radioM: number): GeoJsonFeature {
    const circle = turf.circle([lon, lat], radioM, { steps: 72, units: 'meters' });
    return circle as unknown as GeoJsonFeature;
  }
}
