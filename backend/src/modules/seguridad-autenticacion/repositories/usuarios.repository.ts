import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { UsuarioAppModel } from '../models/usuario.model';

@Injectable()
export class UsuariosRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async buscarPorCorreo(correo: string): Promise<UsuarioAppModel | null> {
    const rows: UsuarioAppModel[] = await this.dataSource.query(
      `SELECT id, correo, nombre, password_hash AS "passwordHash", rol, grupo_id AS "grupoId", activo
       FROM app_auth.usuario_app WHERE lower(correo) = lower($1) LIMIT 1`,
      [correo],
    );
    return rows[0] ?? null;
  }

  async buscarPorId(id: number): Promise<UsuarioAppModel | null> {
    const rows: UsuarioAppModel[] = await this.dataSource.query(
      `SELECT id, correo, nombre, password_hash AS "passwordHash", rol, grupo_id AS "grupoId", activo
       FROM app_auth.usuario_app WHERE id = $1 LIMIT 1`,
      [id],
    );
    return rows[0] ?? null;
  }
}
