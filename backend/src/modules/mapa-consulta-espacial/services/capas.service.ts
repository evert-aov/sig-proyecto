import { BadRequestException, Injectable } from '@nestjs/common';
import { GeoJsonFeatureCollection } from '../../../common/models/geojson.model';
import { FiltroCapas, NombreCapa } from '../models/capa.model';
import { CapasRepository } from '../repositories/capas.repository';

const CAPAS_VALIDAS: ReadonlySet<string> = new Set([
  'sedes',
  'edificios',
  'ambientes',
  'centros-internos',
  'puntos-interes',
  'areas',
  'vias',
]);

@Injectable()
export class CapasService {
  constructor(private readonly capasRepository: CapasRepository) {}

  async obtenerCapa(capa: string, filtro: FiltroCapas): Promise<GeoJsonFeatureCollection> {
    if (!CAPAS_VALIDAS.has(capa)) {
      throw new BadRequestException(
        `Capa '${capa}' no válida. Capas soportadas: ${Array.from(CAPAS_VALIDAS).join(', ')}`,
      );
    }
    return this.capasRepository.obtenerGeoJson(capa as NombreCapa, filtro);
  }
}
