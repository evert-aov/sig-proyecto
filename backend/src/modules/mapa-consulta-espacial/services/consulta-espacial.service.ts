import { BadRequestException, Injectable } from '@nestjs/common';
import { GeoJsonFeatureCollection } from '../../../common/models/geojson.model';
import {
  ConsultaEspacialRepository,
  ConsultaRangoFacultadResponse,
  ConsultaRangoResponse,
  EstadisticasCentrosResponse,
} from '../repositories/consulta-espacial.repository';

@Injectable()
export class ConsultaEspacialService {
  constructor(private readonly consultaEspacialRepository: ConsultaEspacialRepository) {}

  obtenerAmbientesEnSede(sedeCodigo: string): Promise<GeoJsonFeatureCollection> {
    return this.consultaEspacialRepository.obtenerAmbientesEnSede(sedeCodigo.toUpperCase());
  }

  obtenerEstadisticasCentros(): Promise<EstadisticasCentrosResponse> {
    return this.consultaEspacialRepository.obtenerEstadisticasCentros();
  }

  obtenerCentrosEnRango(
    lon: number,
    lat: number,
    radioM = 200,
  ): Promise<ConsultaRangoResponse> {
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
      throw new BadRequestException('Coordenadas lon y lat válidas son obligatorias.');
    }
    const radio = this.normalizarRadio(radioM);
    return this.consultaEspacialRepository.obtenerCentrosEnRango(lon, lat, radio);
  }

  obtenerCentrosEnRangoDesdeFacultad(
    facultadId: number,
    radioM = 200,
  ): Promise<ConsultaRangoFacultadResponse> {
    if (!Number.isInteger(facultadId) || facultadId <= 0) {
      throw new BadRequestException('Debe indicar un facultadId válido.');
    }
    const radio = this.normalizarRadio(radioM);
    return this.consultaEspacialRepository.obtenerCentrosEnRangoDesdeFacultad(facultadId, radio);
  }

  private normalizarRadio(radioM: number): number {
    if (!Number.isFinite(radioM) || radioM <= 0) {
      return 200;
    }
    return Math.min(Math.max(Math.round(radioM), 10), 10000);
  }
}
