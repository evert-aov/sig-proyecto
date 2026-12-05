import { Injectable } from '@nestjs/common';
import { QaTopologicaModel, ResumenSuperficieSedeModel } from '../models/espacial.model';
import { EspacialRepository } from '../repositories/espacial.repository';

@Injectable()
export class EspacialService {
  constructor(private readonly espacialRepository: EspacialRepository) {}

  obtenerResumen(): Promise<ResumenSuperficieSedeModel[]> {
    return this.espacialRepository.obtenerResumenSuperficies();
  }

  obtenerQaTopologica(): Promise<QaTopologicaModel> {
    return this.espacialRepository.obtenerQaTopologica();
  }
}
