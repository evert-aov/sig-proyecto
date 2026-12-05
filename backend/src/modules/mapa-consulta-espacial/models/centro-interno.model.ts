import { FotoResumen } from '../../../common/models/foto-resumen.model';

export interface CentroInternoModel {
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
  verificadoEn: string | null;
  grupoId: number;
  tipoCodigo: string;
  tipoNombre: string;
  categoria: string;
  color: string;
  icono: string;
  unidadId: number | null;
  unidadCodigo: string | null;
  unidadNombre: string | null;
  unidadSigla: string | null;
  unidadResponsable: string | null;
  unidadCorreo: string | null;
  facultadId: number | null;
  facultadCodigo: string | null;
  facultadNombre: string | null;
  facultadSigla: string | null;
  edificioId: number | null;
  edificioCodigo: string | null;
  edificioNombre: string | null;
  edificioPisos: number | null;
  edificioAscensor: boolean;
  sedeId: number | null;
  sedeCodigo: string | null;
  sedeNombre: string | null;
  llegadaSinEscaleras: boolean;
  fotoPrincipal: string | null;
  fotos: FotoResumen[];
  lon: number;
  lat: number;
}

export interface FiltroCentrosInternos {
  facultadId?: number;
  sedeCodigo?: string;
  soloSinEscaleras?: boolean;
  texto?: string;
}
