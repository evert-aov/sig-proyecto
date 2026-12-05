export interface ResultadoLogin {
  accessToken: string;
  usuario: {
    id: number;
    correo: string;
    nombre: string;
    rol: string;
    grupoId: number;
  };
}
