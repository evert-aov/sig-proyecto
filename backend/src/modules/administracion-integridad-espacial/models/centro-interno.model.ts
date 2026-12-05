export interface DatosCrearCentroInterno {
  codigo: string;
  nombre: string;
  alias: string[];
  piso: number;
  referencia?: string;
  encargado?: string;
  telefono?: string;
  horario?: string;
  servicios: string[];
  descripcion?: string;
  unidadCodigo?: string;
  edificioCodigo?: string;
  sedeCodigo?: string;
  lon: number;
  lat: number;
  grupoId: number;
}

export interface DatosActualizarCentroInterno {
  nombre?: string;
  alias?: string[];
  piso?: number;
  referencia?: string;
  encargado?: string;
  telefono?: string;
  horario?: string;
  servicios?: string[];
  descripcion?: string;
  unidadCodigo?: string;
  edificioCodigo?: string;
  lon?: number;
  lat?: number;
}
