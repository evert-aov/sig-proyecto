export interface BusquedaResultadoModel {
  entidad: 'ambiente' | 'edificio';
  id: number;
  codigo: string;
  nombre: string;
  subtitulo: string;
  categoria: string;
  color: string;
  sedeCodigo: string | null;
  facultadNombre: string | null;
  lon: number;
  lat: number;
  relevancia: number;
}
