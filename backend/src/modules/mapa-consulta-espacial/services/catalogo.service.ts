import { Injectable } from '@nestjs/common';
import { EdificioResumenModel } from '../../../common/models/edificio-resumen.model';
import { FacultadModel, LeyendaItemModel, SedeModel, UnidadCentroModel } from '../models/catalogo.model';
import { CatalogoRepository } from '../repositories/catalogo.repository';

@Injectable()
export class CatalogoService {
  constructor(private readonly catalogoRepository: CatalogoRepository) {}

  obtenerLeyenda(): Promise<LeyendaItemModel[]> {
    return this.catalogoRepository.obtenerLeyenda();
  }

  obtenerFacultades(): Promise<FacultadModel[]> {
    return this.catalogoRepository.obtenerFacultades();
  }

  obtenerSedes(): Promise<SedeModel[]> {
    return this.catalogoRepository.obtenerSedes();
  }

  obtenerEdificios(): Promise<EdificioResumenModel[]> {
    return this.catalogoRepository.obtenerEdificios();
  }

  obtenerUnidadesCentro(): Promise<UnidadCentroModel[]> {
    return this.catalogoRepository.obtenerUnidadesCentro();
  }
}
