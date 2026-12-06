import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SigApiService } from '../../../../core/api/sig-api.service';
import { FotoResumen } from '../../../../core/models/sig.models';
import { AdminStateFacade } from '../../../../core/state/admin-state.facade';
import { CamaraCapturaComponent } from './camara-captura.component';

@Component({
  selector: 'app-fotos-centro',
  standalone: true,
  imports: [CamaraCapturaComponent],
  templateUrl: './fotos-centro.component.html',
  styleUrl: './fotos-centro.component.scss',
})
export class FotosCentroComponent {
  readonly codigo = input.required<string>();
  readonly puedeSubir = input.required<boolean>();
  private readonly api = inject(SigApiService);
  private readonly admin = inject(AdminStateFacade);
  readonly detalle = rxResource({
    params: () => this.codigo(),
    stream: ({ params }) => this.api.obtenerCentroInterno(params),
  });
  readonly subiendo = signal<FotoResumen['tipo'] | null>(null);

  readonly entrada = computed(() => {
    if (this.puedeSubir() || !this.detalle.hasValue()) return undefined;
    return this.detalle.value().fotos.find(foto => foto.tipo === 'puerta');
  });

  readonly grupos = computed(() => {
    const fotos = this.detalle.hasValue() ? this.detalle.value().fotos : [];
    return (['puerta', 'fachada', 'interior', 'referencia'] as const).map(tipo => ({
      tipo,
      titulo: tipo.charAt(0).toUpperCase() + tipo.slice(1),
      fotos: fotos.filter(foto => foto.tipo === tipo && foto.id !== this.entrada()?.id),
    })).filter(grupo => this.puedeSubir() || grupo.fotos.length > 0);
  });

  async subirArchivo(tipo: FotoResumen['tipo'], archivo: File): Promise<void> {
    if (!archivo || !this.puedeSubir() || this.subiendo()) return;
    this.subiendo.set(tipo);
    try {
      if (await this.admin.subirFoto(this.codigo(), tipo, tipo === 'puerta', archivo)) {
        this.detalle.reload();
      }
    } finally {
      this.subiendo.set(null);
    }
  }
}
