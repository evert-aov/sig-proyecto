import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { BusquedaResultadoModel } from '../models/busqueda.model';

@Injectable()
export class BusquedaRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async buscar(texto: string): Promise<BusquedaResultadoModel[]> {
    const rows = await this.dataSource.query(
      `SELECT entidad, id, codigo, nombre, subtitulo, categoria, color,
              sede_codigo AS "sedeCodigo", facultad_nombre AS "facultadNombre",
              lon::float8, lat::float8, relevancia
       FROM public.buscar($1)`,
      [texto],
    );
    return rows;
  }
}
