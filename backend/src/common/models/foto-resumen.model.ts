export interface FotoResumen {
  id: number;
  ruta: string;
  tipo: 'fachada' | 'puerta' | 'interior' | 'referencia';
  principal: boolean;
  descripcion: string | null;
  tomadaEn: string | null;
}
