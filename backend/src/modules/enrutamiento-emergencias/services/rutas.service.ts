import { Injectable } from '@nestjs/common';
import { CalcularRutaDto } from '../dtos/calcular-ruta.dto';
import { RutaCalculadaModel } from '../models/ruta.model';
import { RutasRepository } from '../repositories/rutas.repository';

@Injectable()
export class RutasService {
  constructor(private readonly rutasRepository: RutasRepository) {}

  calcular(dto: CalcularRutaDto): Promise<RutaCalculadaModel> {
    return this.rutasRepository.calcularRuta(
      dto.oLon,
      dto.oLat,
      dto.dLon,
      dto.dLat,
      dto.soloAccesible ?? false,
      dto.radioM ?? 40,
    );
  }
}
