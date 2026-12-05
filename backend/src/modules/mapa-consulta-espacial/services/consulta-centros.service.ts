import { Injectable, NotFoundException } from '@nestjs/common';
import { CentroInternoModel, FiltroCentrosInternos } from '../models/centro-interno.model';
import { ConsultaCentrosRepository } from '../repositories/consulta-centros.repository';

@Injectable()
export class ConsultaCentrosService {
  constructor(private readonly consultaCentrosRepository: ConsultaCentrosRepository) {}

  listar(filtro: FiltroCentrosInternos): Promise<CentroInternoModel[]> {
    return this.consultaCentrosRepository.listar(filtro);
  }

  async obtenerPorCodigo(codigo: string): Promise<CentroInternoModel> {
    const centro = await this.consultaCentrosRepository.obtenerPorCodigo(codigo.toUpperCase());
    if (!centro) {
      throw new NotFoundException(`Centro Interno '${codigo}' no encontrado.`);
    }
    return centro;
  }
}
