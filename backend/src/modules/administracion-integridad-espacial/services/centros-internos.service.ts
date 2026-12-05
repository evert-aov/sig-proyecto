import { Injectable, NotFoundException } from '@nestjs/common';
import { ActualizarCentroInternoDto } from '../dtos/actualizar-centro-interno.dto';
import { CrearCentroInternoDto } from '../dtos/crear-centro-interno.dto';
import { CentroInternoModel } from '../../mapa-consulta-espacial/models/centro-interno.model';
import {
  DatosActualizarCentroInterno,
  DatosCrearCentroInterno,
} from '../models/centro-interno.model';
import { CentrosInternosRepository } from '../repositories/centros-internos.repository';

@Injectable()
export class CentrosInternosService {
  constructor(private readonly centrosInternosRepository: CentrosInternosRepository) {}

  crear(dto: CrearCentroInternoDto): Promise<CentroInternoModel> {
    const datos: DatosCrearCentroInterno = {
      codigo: dto.codigo.trim().toUpperCase(),
      nombre: dto.nombre.trim(),
      alias: dto.alias ?? [],
      piso: dto.piso,
      referencia: dto.referencia?.trim(),
      encargado: dto.encargado?.trim(),
      telefono: dto.telefono?.trim(),
      horario: dto.horario?.trim(),
      servicios: dto.servicios ?? [],
      descripcion: dto.descripcion?.trim(),
      unidadCodigo: dto.unidadCodigo?.trim().toUpperCase(),
      edificioCodigo: dto.edificioCodigo?.trim().toUpperCase(),
      sedeCodigo: dto.sedeCodigo?.trim().toUpperCase(),
      lon: dto.lon,
      lat: dto.lat,
      grupoId: 16,
    };
    return this.centrosInternosRepository.crear(datos);
  }

  async actualizar(codigo: string, dto: ActualizarCentroInternoDto): Promise<CentroInternoModel> {
    const datos: DatosActualizarCentroInterno = {
      nombre: dto.nombre?.trim(),
      alias: dto.alias,
      piso: dto.piso,
      referencia: dto.referencia?.trim(),
      encargado: dto.encargado?.trim(),
      telefono: dto.telefono?.trim(),
      horario: dto.horario?.trim(),
      servicios: dto.servicios,
      descripcion: dto.descripcion?.trim(),
      unidadCodigo: dto.unidadCodigo?.trim().toUpperCase(),
      edificioCodigo: dto.edificioCodigo?.trim().toUpperCase(),
      lon: dto.lon,
      lat: dto.lat,
    };
    const actualizado = await this.centrosInternosRepository.actualizar(codigo.toUpperCase(), datos);
    if (!actualizado) {
      throw new NotFoundException(`Centro Interno '${codigo}' no encontrado.`);
    }
    return actualizado;
  }

  async eliminar(codigo: string): Promise<{ eliminado: boolean; codigo: string }> {
    const ok = await this.centrosInternosRepository.eliminar(codigo.toUpperCase());
    if (!ok) {
      throw new NotFoundException(`Centro Interno '${codigo}' no encontrado.`);
    }
    return { eliminado: true, codigo: codigo.toUpperCase() };
  }
}
