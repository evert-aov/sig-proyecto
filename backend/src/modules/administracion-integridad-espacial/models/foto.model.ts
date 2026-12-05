export interface DatosRegistrarFoto {
  ambienteCodigo: string;
  ruta: string;
  tipo: 'fachada' | 'puerta' | 'interior' | 'referencia';
  principal: boolean;
  descripcion?: string;
  grupoId: number;
}

export interface ArchivoFotoSubido {
  originalName: string;
  mimeType: string;
  buffer: Buffer;
  size: number;
}
