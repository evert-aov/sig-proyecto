import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { CentroInternoModel } from '../../mapa-consulta-espacial/models/centro-interno.model';
import { ConsultaCentrosRepository } from '../../mapa-consulta-espacial/repositories/consulta-centros.repository';
import { DatosActualizarCentroInterno, DatosCrearCentroInterno } from '../models/centro-interno.model';

@Injectable()
export class CentrosInternosRepository {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly consultaCentros: ConsultaCentrosRepository,
  ) {}

  async crear(datos: DatosCrearCentroInterno): Promise<CentroInternoModel> {
    const unidadId = await this.resolverUnidadId(datos.unidadCodigo);
    const edificioId = await this.resolverEdificioId(datos.edificioCodigo);
    const sedeId = await this.resolverSedeId(datos.sedeCodigo);

    await this.dataSource.query(
      `INSERT INTO public.ambiente (
        codigo, nombre, alias, piso, referencia, encargado, telefono, horario,
        servicios, descripcion, verificado_en, geom, tipo_ambiente_id,
        unidad_id, edificio_id, sede_id, grupo_id
      )
      SELECT
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, CURRENT_DATE, ST_SetSRID(ST_MakePoint($11, $12), 4326), ta.id,
        $13, $14, $15, $16
      FROM public.tipo_ambiente ta
      WHERE ta.codigo = 'CENTRO_INTERNO'`,
      [
        datos.codigo,
        datos.nombre,
        datos.alias,
        datos.piso,
        datos.referencia ?? null,
        datos.encargado ?? null,
        datos.telefono ?? null,
        datos.horario ?? null,
        datos.servicios,
        datos.descripcion ?? null,
        datos.lon,
        datos.lat,
        unidadId,
        edificioId,
        sedeId,
        datos.grupoId,
      ],
    );

    const creado = await this.consultaCentros.obtenerPorCodigo(datos.codigo);
    if (!creado) {
      throw new BadRequestException('No se pudo recuperar el Centro Interno creado.');
    }
    return creado;
  }

  async actualizar(codigo: string, datos: DatosActualizarCentroInterno): Promise<CentroInternoModel | null> {
    const existente = await this.consultaCentros.obtenerPorCodigo(codigo);
    if (!existente) {
      return null;
    }

    const unidadId =
      datos.unidadCodigo !== undefined ? await this.resolverUnidadId(datos.unidadCodigo) : existente.unidadId;
    const edificioId =
      datos.edificioCodigo !== undefined ? await this.resolverEdificioId(datos.edificioCodigo) : existente.edificioId;

    const lon = datos.lon ?? existente.lon;
    const lat = datos.lat ?? existente.lat;

    await this.dataSource.query(
      `UPDATE public.ambiente
       SET nombre = COALESCE($2, nombre),
           alias = COALESCE($3, alias),
           piso = COALESCE($4, piso),
           referencia = COALESCE($5, referencia),
           encargado = COALESCE($6, encargado),
           telefono = COALESCE($7, telefono),
           horario = COALESCE($8, horario),
           servicios = COALESCE($9, servicios),
           descripcion = COALESCE($10, descripcion),
           unidad_id = $11,
           edificio_id = $12,
           geom = ST_SetSRID(ST_MakePoint($13, $14), 4326)
       WHERE id = $1`,
      [
        existente.id,
        datos.nombre ?? null,
        datos.alias ?? null,
        datos.piso ?? null,
        datos.referencia ?? null,
        datos.encargado ?? null,
        datos.telefono ?? null,
        datos.horario ?? null,
        datos.servicios ?? null,
        datos.descripcion ?? null,
        unidadId,
        edificioId,
        lon,
        lat,
      ],
    );

    return this.consultaCentros.obtenerPorCodigo(codigo);
  }

  async eliminar(codigo: string): Promise<boolean> {
    const res = await this.dataSource.query(
      `DELETE FROM public.ambiente a
       USING public.tipo_ambiente ta
       WHERE a.tipo_ambiente_id = ta.id
         AND ta.codigo = 'CENTRO_INTERNO'
         AND a.codigo = $1
       RETURNING a.id`,
      [codigo],
    );
    return res.length > 0;
  }

  private async resolverUnidadId(codigo?: string): Promise<number | null> {
    if (!codigo) return null;
    const rows: Array<{ id: number }> = await this.dataSource.query(
      `SELECT id FROM public.unidad WHERE codigo = $1 LIMIT 1`,
      [codigo],
    );
    if (rows.length === 0) {
      throw new BadRequestException(`La unidad '${codigo}' no existe.`);
    }
    return rows[0].id;
  }

  private async resolverEdificioId(codigo?: string): Promise<number | null> {
    if (!codigo) return null;
    const rows: Array<{ id: number }> = await this.dataSource.query(
      `SELECT id FROM public.edificio WHERE codigo = $1 LIMIT 1`,
      [codigo],
    );
    if (rows.length === 0) {
      throw new BadRequestException(`El edificio '${codigo}' no existe.`);
    }
    return rows[0].id;
  }

  private async resolverSedeId(codigo?: string): Promise<number | null> {
    if (!codigo) return null;
    const rows: Array<{ id: number }> = await this.dataSource.query(
      `SELECT id FROM public.sede WHERE codigo = $1 LIMIT 1`,
      [codigo],
    );
    if (rows.length === 0) {
      throw new BadRequestException(`La sede '${codigo}' no existe.`);
    }
    return rows[0].id;
  }
}
