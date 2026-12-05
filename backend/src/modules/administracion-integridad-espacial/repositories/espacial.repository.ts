import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { QaTopologicaModel, ResumenSuperficieSedeModel } from '../models/espacial.model';

@Injectable()
export class EspacialRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  obtenerResumenSuperficies(): Promise<ResumenSuperficieSedeModel[]> {
    return this.dataSource.query(
      `SELECT
         s.codigo AS "sedeCodigo",
         s.nombre AS "sedeNombre",
         COALESCE(s.area_m2, 0)::float8 AS "superficieSedeM2",
         (SELECT COUNT(*)::int FROM public.edificio e WHERE e.sede_id = s.id) AS "totalEdificios",
         COALESCE((SELECT SUM(e.area_m2) FROM public.edificio e WHERE e.sede_id = s.id), 0)::float8 AS "superficieEdificiosM2",
         (SELECT COUNT(*)::int FROM public.area ar WHERE ar.sede_id = s.id) AS "totalAreas",
         COALESCE((SELECT SUM(ar.area_m2) FROM public.area ar WHERE ar.sede_id = s.id), 0)::float8 AS "superficieAreasM2",
         COALESCE((SELECT SUM(v.longitud_m) FROM public.via v WHERE v.sede_id = s.id), 0)::float8 AS "longitudViasM",
         (SELECT COUNT(*)::int FROM public.v_ambiente va WHERE va.sede_id = s.id AND va.tipo_codigo = 'CENTRO_INTERNO') AS "totalCentrosInternos"
       FROM public.sede s
       ORDER BY s.id`,
    );
  }

  async obtenerQaTopologica(): Promise<QaTopologicaModel> {
    const [ambientesFueraDeEdificio, viasDesconectadas, entradasSinVia] = await Promise.all([
      this.dataSource.query(
        `SELECT id, codigo, nombre, edificio_codigo AS "edificioCodigo", distancia_m::float8 AS "distanciaM"
         FROM public.v_ambiente_fuera_de_edificio`,
      ),
      this.dataSource.query(
        `SELECT id, codigo, nombre FROM public.v_via_desconectada`,
      ),
      this.dataSource.query(
        `SELECT id, codigo, nombre, distancia_via_m::float8 AS "distanciaViaM"
         FROM public.v_entrada_sin_via`,
      ),
    ]);

    return {
      ambientesFueraDeEdificio,
      viasDesconectadas,
      entradasSinVia,
    };
  }
}
