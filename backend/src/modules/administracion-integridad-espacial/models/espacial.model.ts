export interface ResumenSuperficieSedeModel {
  sedeCodigo: string;
  sedeNombre: string;
  superficieSedeM2: number;
  totalEdificios: number;
  superficieEdificiosM2: number;
  totalAreas: number;
  superficieAreasM2: number;
  longitudViasM: number;
  totalCentrosInternos: number;
}

export interface QaTopologicaModel {
  ambientesFueraDeEdificio: Array<{
    id: number;
    codigo: string;
    nombre: string;
    edificioCodigo: string;
    distanciaM: number;
  }>;
  viasDesconectadas: Array<{
    id: number;
    codigo: string;
    nombre: string | null;
  }>;
  entradasSinVia: Array<{
    id: number;
    codigo: string;
    nombre: string | null;
    distanciaViaM: number;
  }>;
}
