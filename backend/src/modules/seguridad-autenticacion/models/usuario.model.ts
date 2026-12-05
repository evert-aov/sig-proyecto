export interface UsuarioAppModel {
  id: number;
  correo: string;
  nombre: string;
  passwordHash: string;
  rol: 'admin' | 'editor';
  grupoId: number;
  activo: boolean;
}
