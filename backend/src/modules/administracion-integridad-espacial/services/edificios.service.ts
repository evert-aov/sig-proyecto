import { Injectable, NotFoundException } from '@nestjs/common';
import { ActualizarEdificioDto } from '../dtos/actualizar-edificio.dto';
import { EdificioResumenModel } from '../../../common/models/edificio-resumen.model';
import { DatosActualizarEdificio } from '../models/edificio.model';
import { EdificiosRepository } from '../repositories/edificios.repository';

@Injectable()
export class EdificiosService {
  constructor(private readonly edificiosRepository: EdificiosRepository) {}

  async actualizarDescriptivos(codigo: string, dto: ActualizarEdificioDto): Promise<EdificioResumenModel> {
    const datos: DatosActualizarEdificio = {
      nombre: dto.nombre?.trim(),
      alias: dto.alias?.map((a) => a.trim()).filter(Boolean),
      uso: dto.uso,
      pisos: dto.pisos,
      ascensor: dto.ascensor,
      descripcion:
        dto.descripcion === undefined
          ? undefined
          : dto.descripcion === null
            ? null
            : dto.descripcion.trim() || null,
    };

    const actualizado = await this.edificiosRepository.actualizarDescriptivos(codigo.trim().toUpperCase(), datos);
    if (!actualizado) {
      throw new NotFoundException(`Edificio '${codigo}' no encontrado.`);
    }
    return actualizado;
  }
}
