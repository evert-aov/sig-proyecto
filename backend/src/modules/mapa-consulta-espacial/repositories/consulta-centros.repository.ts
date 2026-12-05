import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { FotoResumen } from '../../../common/models/foto-resumen.model';
import { CentroInternoModel, FiltroCentrosInternos } from '../models/centro-interno.model';

interface AmbienteViewRow {
  id: number;
  codigo: string;
  nombre: string;
  alias: string[];
  piso: number;
  referencia: string | null;
  encargado: string | null;
  telefono: string | null;
  horario: string | null;
  servicios: string[];
  descripcion: string | null;
  verificado_en: string | null;
  grupo_id: number;
  tipo_codigo: string;
  tipo_nombre: string;
  categoria: string;
  color: string;
  icono: string;
  unidad_id: number | null;
  unidad_codigo: string | null;
  unidad_nombre: string | null;
  unidad_sigla: string | null;
  unidad_responsable: string | null;
  unidad_correo: string | null;
  facultad_id: number | null;
  facultad_codigo: string | null;
  facultad_nombre: string | null;
  facultad_sigla: string | null;
  edificio_id: number | null;
  edificio_codigo: string | null;
  edificio_nombre: string | null;
  edificio_pisos: number | null;
  edificio_ascensor: boolean;
  sede_id: number | null;
  sede_codigo: string | null;
  sede_nombre: string | null;
  llegada_sin_escaleras: boolean;
  foto_principal: string | null;
  lon: number;
  lat: number;
}

@Injectable()
export class ConsultaCentrosRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async listar(filtro: FiltroCentrosInternos): Promise<CentroInternoModel[]> {
    const rows: AmbienteViewRow[] = await this.dataSource.query(
      `SELECT va.*
       FROM public.v_ambiente va
       WHERE va.tipo_codigo = 'CENTRO_INTERNO'
         AND ($1::int IS NULL OR va.facultad_id = $1)
         AND ($2::text IS NULL OR va.sede_codigo = upper($2))
         AND ($3::boolean IS NULL OR $3 = false OR va.llegada_sin_escaleras = true)
         AND ($4::text IS NULL OR (
           unaccent(lower(va.nombre)) LIKE '%' || unaccent(lower($4)) || '%'
           OR unaccent(lower(va.codigo)) LIKE '%' || unaccent(lower($4)) || '%'
           OR unaccent(lower(COALESCE(va.unidad_sigla, ''))) LIKE '%' || unaccent(lower($4)) || '%'
           OR unaccent(lower(COALESCE(va.facultad_nombre, ''))) LIKE '%' || unaccent(lower($4)) || '%'
         ))
       ORDER BY va.facultad_sigla NULLS LAST, va.nombre`,
      [
        filtro.facultadId ?? null,
        filtro.sedeCodigo ?? null,
        filtro.soloSinEscaleras ?? null,
        filtro.texto?.trim() || null,
      ],
    );

    return rows.map((row) => this.mapRow(row, []));
  }

  async obtenerPorCodigo(codigo: string): Promise<CentroInternoModel | null> {
    const rows: AmbienteViewRow[] = await this.dataSource.query(
      `SELECT va.*
       FROM public.v_ambiente va
       WHERE va.codigo = $1 AND va.tipo_codigo = 'CENTRO_INTERNO'
       LIMIT 1`,
      [codigo],
    );
    if (rows.length === 0) {
      return null;
    }
    const row = rows[0];
    const fotos: FotoResumen[] = await this.dataSource.query(
      `SELECT id, ruta, tipo, principal, descripcion, tomada_en::text AS "tomadaEn"
       FROM public.foto
       WHERE ambiente_id = $1
       ORDER BY principal DESC, id ASC`,
      [row.id],
    );
    return this.mapRow(row, fotos);
  }

  private mapRow(row: AmbienteViewRow, fotos: FotoResumen[]): CentroInternoModel {
    return {
      id: row.id,
      codigo: row.codigo,
      nombre: row.nombre,
      alias: row.alias ?? [],
      piso: row.piso,
      referencia: row.referencia,
      encargado: row.encargado,
      telefono: row.telefono,
      horario: row.horario,
      servicios: row.servicios ?? [],
      descripcion: row.descripcion,
      verificadoEn: row.verificado_en,
      grupoId: row.grupo_id,
      tipoCodigo: row.tipo_codigo,
      tipoNombre: row.tipo_nombre,
      categoria: row.categoria,
      color: row.color,
      icono: row.icono,
      unidadId: row.unidad_id,
      unidadCodigo: row.unidad_codigo,
      unidadNombre: row.unidad_nombre,
      unidadSigla: row.unidad_sigla,
      unidadResponsable: row.unidad_responsable,
      unidadCorreo: row.unidad_correo,
      facultadId: row.facultad_id,
      facultadCodigo: row.facultad_codigo,
      facultadNombre: row.facultad_nombre,
      facultadSigla: row.facultad_sigla,
      edificioId: row.edificio_id,
      edificioCodigo: row.edificio_codigo,
      edificioNombre: row.edificio_nombre,
      edificioPisos: row.edificio_pisos,
      edificioAscensor: row.edificio_ascensor,
      sedeId: row.sede_id,
      sedeCodigo: row.sede_codigo,
      sedeNombre: row.sede_nombre,
      llegadaSinEscaleras: row.llegada_sin_escaleras,
      fotoPrincipal: row.foto_principal,
      fotos,
      lon: Number(row.lon),
      lat: Number(row.lat),
    };
  }
}
