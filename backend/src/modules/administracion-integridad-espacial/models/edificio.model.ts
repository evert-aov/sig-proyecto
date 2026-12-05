export type UsoEdificio = 'academico' | 'administrativo' | 'servicios' | 'deportivo' | 'mixto';

export interface DatosActualizarEdificio {
  nombre?: string;
  alias?: string[];
  uso?: UsoEdificio;
  pisos?: number;
  ascensor?: boolean;
  descripcion?: string | null;
}
