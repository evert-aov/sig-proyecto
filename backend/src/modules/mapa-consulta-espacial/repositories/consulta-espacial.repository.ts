import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { GeoJsonFeatureCollection } from '../../../common/models/geojson.model';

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
}
