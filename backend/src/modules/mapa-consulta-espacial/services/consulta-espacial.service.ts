import { Injectable } from '@nestjs/common';
import { GeoJsonFeatureCollection } from '../../../common/models/geojson.model';
import { ConsultaEspacialRepository } from '../repositories/consulta-espacial.repository';

@Injectable()
export class ConsultaEspacialService {
  constructor(private readonly consultaEspacialRepository: ConsultaEspacialRepository) {}

  obtenerAmbientesEnSede(sedeCodigo: string): Promise<GeoJsonFeatureCollection> {
    return this.consultaEspacialRepository.obtenerAmbientesEnSede(sedeCodigo.toUpperCase());
  }
}
