import { Injectable } from '@nestjs/common';
import { BusquedaResultadoModel } from '../models/busqueda.model';
import { BusquedaRepository } from '../repositories/busqueda.repository';

@Injectable()
export class BusquedaService {
  constructor(private readonly busquedaRepository: BusquedaRepository) {}

  buscar(texto: string): Promise<BusquedaResultadoModel[]> {
    return this.busquedaRepository.buscar(texto);
  }
}
