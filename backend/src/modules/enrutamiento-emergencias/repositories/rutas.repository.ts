import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { RutaCalculadaModel } from '../models/ruta.model';

@Injectable()
export class RutasRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async calcularRuta(
    oLon: number,
    oLat: number,
    dLon: number,
    dLat: number,
    soloAccesible: boolean,
    radioM: number,
  ): Promise<RutaCalculadaModel> {
    const rows: Array<{ ruta: RutaCalculadaModel }> = await this.dataSource.query(
      `SELECT public.ruta($1, $2, $3, $4, $5, $6) AS ruta`,
      [oLon, oLat, dLon, dLat, soloAccesible, radioM],
    );
    return rows[0]?.ruta ?? { encontrada: false, mensaje: 'No se pudo calcular la ruta.' };
  }
}
