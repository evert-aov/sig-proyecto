import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ImagenCaptureService {
  /**
   * Comprime y normaliza cualquier imagen (cámara móvil, webcam o galería) a JPEG <= 1600px
   * para garantizar subidas rápidas y compatibles con el backend en producción.
   */
  async prepararParaSubida(archivo: File, nombreBase = 'captura'): Promise<File> {
    if (!archivo.type.startsWith('image/')) {
      return archivo;
    }

    try {
      const bitmap = await this.cargarImagen(archivo);
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return archivo;

      ctx.drawImage(bitmap.source, 0, 0, width, height);
      bitmap.cleanup();

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.85),
      );
      if (!blob) return archivo;

      const baseLimpia = (archivo.name.replace(/\.[^.]+$/, '') || nombreBase)
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .slice(0, 40) || 'captura';

      return new File([blob], `${baseLimpia}.jpg`, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });
    } catch {
      return archivo;
    }
  }

  /**
   * Captura un fotograma JPEG desde un elemento <video> activo de la cámara web/trasera.
   */
  async capturarDesdeVideo(video: HTMLVideoElement, nombreBase = 'camara'): Promise<File | null> {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return null;

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(vw, vh));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vw * scale));
    canvas.height = Math.max(1, Math.round(vh * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.86),
    );
    if (!blob) return null;

    return new File([blob], `${nombreBase}-${Date.now()}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  }

  private async cargarImagen(
    archivo: File,
  ): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
    if ('createImageBitmap' in window) {
      const bmp = await createImageBitmap(archivo);
      return {
        source: bmp,
        width: bmp.width,
        height: bmp.height,
        cleanup: () => bmp.close(),
      };
    }

    const url = URL.createObjectURL(archivo);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      cleanup: () => URL.revokeObjectURL(url),
    };
  }
}
