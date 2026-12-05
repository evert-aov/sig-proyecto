import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { GeoJsonFeatureCollection } from '../../../common/models/geojson.model';

export interface CentroEnRangoItem {
  id: number;
  codigo: string;
  nombre: string;
  facultadId: number | null;
  facultadSigla: string | null;
  facultadNombre: string | null;
  edificioCodigo: string | null;
  edificioNombre: string | null;
  sedeCodigo: string | null;
  piso: number;
  llegadaSinEscaleras: boolean;
  distanciaM: number;
  esMismaFacultad?: boolean;
  lon: number;
  lat: number;
}

export interface ConsultaRangoResponse {
  origen: { lon: number; lat: number };
  radioM: number;
  cantidad: number;
  centros: CentroEnRangoItem[];
}

export interface ConsultaRangoFacultadResponse {
  facultad: {
    id: number;
    codigo: string;
    sigla: string | null;
    nombre: string;
    centroideLon: number;
    centroideLat: number;
  };
  radioM: number;
  cantidad: number;
  cantidadPropios: number;
  cantidadOtrasFacultades: number;
  centros: CentroEnRangoItem[];
}

export interface EstadisticasCentrosResponse {
  totalCentrosInternos: number;
  totalFacultadesConCentros: number;
  totalAccesibles: number;
  porFacultad: Array<{
    facultadId: number | null;
    facultadCodigo: string | null;
    facultadSigla: string | null;
    facultadNombre: string;
    cantidad: number;
  }>;
  porSede: Array<{
    sedeCodigo: string;
    sedeNombre: string;
    cantidad: number;
  }>;
}

@Injectable()
export class ConsultaEspacialRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async obtenerAmbientesEnSede(sedeCodigo: string): Promise<GeoJsonFeatureCollection> {
    const rows: Array<{ id: number; geometry: unknown; properties: Record<string, unknown> }> =
      await this.dataSource.query(
        `SELECT va.id, ST_AsGeoJSON(va.geom)::jsonb AS geometry,
          jsonb_build_object(
            'id', va.id, 'codigo', va.codigo, 'nombre', va.nombre,
            'tipo_codigo', va.tipo_codigo, 'color', va.color,
            'facultad_nombre', va.facultad_nombre, 'edificio_codigo', va.edificio_codigo,
            'sede_codigo', s.codigo
          ) AS properties
         FROM public.v_ambiente va
         JOIN public.sede s ON s.codigo = upper($1)
         WHERE s.geom IS NOT NULL AND ST_Contains(s.geom, va.geom)`,
        [sedeCodigo],
      );

    return {
      type: 'FeatureCollection',
      features: rows.map((r) => ({
        type: 'Feature',
        id: r.id,
        geometry: r.geometry as GeoJsonFeatureCollection['features'][number]['geometry'],
        properties: r.properties,
      })),
    };
  }

  async obtenerEstadisticasCentros(): Promise<EstadisticasCentrosResponse> {
    const [totales] = await this.dataSource.query<
      Array<{ total: string; facultades: string; accesibles: string }>
    >(
      `SELECT
         COUNT(*)::text AS total,
         COUNT(DISTINCT va.facultad_id)::text AS facultades,
         COUNT(*) FILTER (WHERE va.llegada_sin_escaleras)::text AS accesibles
       FROM public.v_ambiente va
       WHERE va.tipo_codigo = 'CENTRO_INTERNO'`,
    );

    const porFacultadRows = await this.dataSource.query<
      Array<{
        facultad_id: number | null;
        facultad_codigo: string | null;
        facultad_sigla: string | null;
        facultad_nombre: string;
        cantidad: string;
      }>
    >(
      `SELECT
         va.facultad_id,
         va.facultad_codigo,
         va.facultad_sigla,
         COALESCE(va.facultad_nombre, 'Sin facultad asignada') AS facultad_nombre,
         COUNT(*)::text AS cantidad
       FROM public.v_ambiente va
       WHERE va.tipo_codigo = 'CENTRO_INTERNO'
       GROUP BY va.facultad_id, va.facultad_codigo, va.facultad_sigla, va.facultad_nombre
       ORDER BY COUNT(*) DESC, facultad_nombre ASC`,
    );

    const porSedeRows = await this.dataSource.query<
      Array<{ sede_codigo: string; sede_nombre: string; cantidad: string }>
    >(
      `SELECT
         COALESCE(va.sede_codigo, 'SIN_SEDE') AS sede_codigo,
         COALESCE(va.sede_nombre, 'Sin sede asignada') AS sede_nombre,
         COUNT(*)::text AS cantidad
       FROM public.v_ambiente va
       WHERE va.tipo_codigo = 'CENTRO_INTERNO'
       GROUP BY va.sede_codigo, va.sede_nombre
       ORDER BY COUNT(*) DESC, sede_codigo ASC`,
    );

    return {
      totalCentrosInternos: Number(totales?.total ?? 0),
      totalFacultadesConCentros: Number(totales?.facultades ?? 0),
      totalAccesibles: Number(totales?.accesibles ?? 0),
      porFacultad: porFacultadRows.map((r) => ({
        facultadId: r.facultad_id,
        facultadCodigo: r.facultad_codigo,
        facultadSigla: r.facultad_sigla,
        facultadNombre: r.facultad_nombre,
        cantidad: Number(r.cantidad),
      })),
      porSede: porSedeRows.map((r) => ({
        sedeCodigo: r.sede_codigo,
        sedeNombre: r.sede_nombre,
        cantidad: Number(r.cantidad),
      })),
    };
  }

  async obtenerCentrosEnRango(
    lon: number,
    lat: number,
    radioM: number,
  ): Promise<ConsultaRangoResponse> {
    const rows = await this.dataSource.query<
      Array<{
        id: number;
        codigo: string;
        nombre: string;
        facultad_id: number | null;
        facultad_sigla: string | null;
        facultad_nombre: string | null;
        edificio_codigo: string | null;
        edificio_nombre: string | null;
        sede_codigo: string | null;
        piso: number;
        llegada_sin_escaleras: boolean;
        distancia_m: string;
        lon: number;
        lat: number;
      }>
    >(
      `WITH origen AS (
         SELECT ST_SetSRID(ST_MakePoint($1, $2), 4326) AS geom
       )
       SELECT
         va.id, va.codigo, va.nombre,
         va.facultad_id, va.facultad_sigla, va.facultad_nombre,
         va.edificio_codigo, va.edificio_nombre, va.sede_codigo,
         va.piso, va.llegada_sin_escaleras,
         ROUND(ST_Distance(va.geom::geography, o.geom::geography)::numeric, 1)::text AS distancia_m,
         va.lon, va.lat
       FROM public.v_ambiente va
       CROSS JOIN origen o
       WHERE va.tipo_codigo = 'CENTRO_INTERNO'
         AND ST_DWithin(va.geom::geography, o.geom::geography, $3)
       ORDER BY ST_Distance(va.geom::geography, o.geom::geography) ASC, va.codigo ASC`,
      [lon, lat, radioM],
    );

    const centros: CentroEnRangoItem[] = rows.map((r) => ({
      id: r.id,
      codigo: r.codigo,
      nombre: r.nombre,
      facultadId: r.facultad_id,
      facultadSigla: r.facultad_sigla,
      facultadNombre: r.facultad_nombre,
      edificioCodigo: r.edificio_codigo,
      edificioNombre: r.edificio_nombre,
      sedeCodigo: r.sede_codigo,
      piso: r.piso,
      llegadaSinEscaleras: r.llegada_sin_escaleras,
      distanciaM: Number(r.distancia_m),
      lon: Number(r.lon),
      lat: Number(r.lat),
    }));

    return {
      origen: { lon, lat },
      radioM,
      cantidad: centros.length,
      centros,
    };
  }

  async obtenerCentrosEnRangoDesdeFacultad(
    facultadId: number,
    radioM: number,
  ): Promise<ConsultaRangoFacultadResponse> {
    const [fac] = await this.dataSource.query<
      Array<{
        id: number;
        codigo: string;
        sigla: string | null;
        nombre: string;
        centroide_lon: number | null;
        centroide_lat: number | null;
      }>
    >(
      `SELECT
         u.id,
         u.codigo,
         u.sigla,
         u.nombre,
         ST_X(ST_Centroid(ST_Collect(va.geom))) AS centroide_lon,
         ST_Y(ST_Centroid(ST_Collect(va.geom))) AS centroide_lat
       FROM public.unidad u
       LEFT JOIN public.v_ambiente va
         ON va.facultad_id = u.id AND va.tipo_codigo = 'CENTRO_INTERNO'
       WHERE u.id = $1 AND u.tipo = 'facultad'
       GROUP BY u.id, u.codigo, u.sigla, u.nombre`,
      [facultadId],
    );

    if (!fac) {
      throw new NotFoundException(`No se encontró la facultad con id ${facultadId}.`);
    }
    if (fac.centroide_lon == null || fac.centroide_lat == null) {
      throw new NotFoundException(
        `La facultad ${fac.sigla || fac.nombre} aún no tiene Centros Internos georreferenciados como punto de referencia.`,
      );
    }

    const base = await this.obtenerCentrosEnRango(
      Number(fac.centroide_lon),
      Number(fac.centroide_lat),
      radioM,
    );

    const centros = base.centros.map((c) => ({
      ...c,
      esMismaFacultad: c.facultadId === fac.id,
    }));

    const cantidadPropios = centros.filter((c) => c.esMismaFacultad).length;

    return {
      facultad: {
        id: fac.id,
        codigo: fac.codigo,
        sigla: fac.sigla,
        nombre: fac.nombre,
        centroideLon: Number(fac.centroide_lon),
        centroideLat: Number(fac.centroide_lat),
      },
      radioM,
      cantidad: centros.length,
      cantidadPropios,
      cantidadOtrasFacultades: centros.length - cantidadPropios,
      centros,
    };
  }
}
