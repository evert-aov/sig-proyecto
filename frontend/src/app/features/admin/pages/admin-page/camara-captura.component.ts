import {
  Component,
  ElementRef,
  OnDestroy,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ImagenCaptureService } from '../../../../core/services/imagen-capture.service';

@Component({
  selector: 'app-camara-captura',
  standalone: true,
  templateUrl: './camara-captura.component.html',
  styleUrl: './camara-captura.component.scss',
})
export class CamaraCapturaComponent implements OnDestroy {
  private readonly imgService = inject(ImagenCaptureService);
  private readonly videoRef = viewChild<ElementRef<HTMLVideoElement>>('videoEl');

  readonly etiqueta = input('foto');
  readonly deshabilitado = input(false);
  readonly fotoCapturada = output<File>();

  readonly procesando = signal(false);
  readonly camaraActiva = signal(false);
  readonly errorCamara = signal<string | null>(null);

  private stream: MediaStream | null = null;

  async onArchivoSeleccionado(inputEl: HTMLInputElement): Promise<void> {
    const file = inputEl.files?.[0];
    if (!file || this.deshabilitado() || this.procesando()) return;
    this.errorCamara.set(null);
    this.procesando.set(true);
    try {
      const preparada = await this.imgService.prepararParaSubida(file, this.etiqueta());
      this.fotoCapturada.emit(preparada);
    } finally {
      inputEl.value = '';
      this.procesando.set(false);
    }
  }

  async abrirCamaraEnVivo(): Promise<void> {
    if (this.deshabilitado() || this.camaraActiva()) return;
    this.errorCamara.set(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      this.errorCamara.set(
        'La cámara en vivo no está disponible en este navegador (requiere HTTPS). Usa el botón "Tomar foto".',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      this.stream = stream;
      this.camaraActiva.set(true);

      setTimeout(() => {
        const video = this.videoRef()?.nativeElement;
        if (video) {
          video.srcObject = stream;
          void video.play().catch(() => {});
        }
      }, 30);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Permiso denegado';
      this.errorCamara.set(
        `No se pudo abrir la cámara en vivo (${msg}). Puedes usar "Tomar foto" o "Galería".`,
      );
    }
  }

  async capturarFrame(): Promise<void> {
    const video = this.videoRef()?.nativeElement;
    if (!video || this.procesando()) return;
    this.procesando.set(true);
    try {
      const file = await this.imgService.capturarDesdeVideo(video, this.etiqueta());
      if (file) {
        this.fotoCapturada.emit(file);
        this.cerrarCamaraEnVivo();
      } else {
        this.errorCamara.set('Espera un instante a que cargue la imagen de la cámara.');
      }
    } finally {
      this.procesando.set(false);
    }
  }

  cerrarCamaraEnVivo(): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    this.camaraActiva.set(false);
  }

  ngOnDestroy(): void {
    this.cerrarCamaraEnVivo();
  }
}
