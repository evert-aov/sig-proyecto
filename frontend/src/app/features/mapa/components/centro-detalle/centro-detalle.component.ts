import { Component, computed, input, output } from '@angular/core';
import { CentroInterno } from '../../../../core/models/sig.models';

@Component({
  selector: 'app-centro-detalle',
  standalone: true,
  templateUrl: './centro-detalle.component.html',
  styleUrl: './centro-detalle.component.scss',
})
export class CentroDetalleComponent {
  readonly centro = input.required<CentroInterno>();
  readonly puerta = computed(() => this.centro().fotos.find(foto => foto.tipo === 'puerta'));
  readonly fotos = computed(() => this.centro().fotos.filter(foto => foto.id !== this.puerta()?.id));
  readonly ubicacion = computed(() => {
    const c = this.centro();
    const modulo = c.edificioCodigo?.replace(/^M(\d+)$/i, 'Módulo $1') || c.edificioNombre || c.sedeNombre || c.sedeCodigo;
    const piso = c.piso === 0 ? 'Planta baja' : c.piso < 0 ? 'Subsuelo ' + -c.piso : 'Piso ' + c.piso;
    return [modulo, piso].filter(Boolean).join(' · ');
  });
  readonly cerrar = output<void>();
  readonly trazarRuta = output<CentroInterno>();
}
