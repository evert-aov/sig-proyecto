import { FotoResumen } from '../../../common/models/foto-resumen.model';
import { Injectable, NotFoundException } from '@nestjs/common';
import { SubirFotoDto } from '../dtos/subir-foto.dto';
import { ArchivoFotoSubido } from '../models/foto.model';
import { FotosRepository } from '../repositories/fotos.repository';
import { LocalFotoStorage } from '../storage/local-foto.storage';

@Injectable()
export class FotosService {
  constructor(
    private readonly fotosRepository: FotosRepository,
    private readonly storage: LocalFotoStorage,
  ) {}

  async subir(dto: SubirFotoDto, archivo: ArchivoFotoSubido): Promise<FotoResumen> {
    const ambienteCodigo = dto.ambienteCodigo.trim().toUpperCase();
    const ruta = await this.storage.guardarFoto('CINT', ambienteCodigo, archivo);
    try {
      return await this.fotosRepository.registrarFotoAmbiente({
        ambienteCodigo,
        ruta,
        tipo: dto.tipo,
        principal: dto.principal ?? false,
        descripcion: dto.descripcion?.trim(),
        grupoId: 16,
      });
    } catch (err) {
      await this.storage.eliminarArchivo(ruta);
      throw err;
    }
  }

  async eliminar(id: number): Promise<{ eliminada: boolean; id: number }> {
    const foto = await this.fotosRepository.obtenerPorId(id);
    if (!foto) {
      throw new NotFoundException(`Foto ${id} no encontrada.`);
    }
    await this.fotosRepository.eliminar(id);
    await this.storage.eliminarArchivo(foto.ruta);
    return { eliminada: true, id };
  }
}
