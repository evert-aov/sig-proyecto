import { DecimalPipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CentroInterno,
  ConsultaRangoFacultadResponse,
  ConsultaRangoResponse,
  EstadisticasCentrosResponse,
  Facultad,
} from '../../../../core/models/sig.models';

@Component({
  selector: 'app-consultas-panel',
  standalone: true,
  imports: [FormsModule, DecimalPipe],
  templateUrl: './consultas-panel.component.html',
  styleUrl: './consultas-panel.component.scss',
})
export class ConsultasPanelComponent {
  @Input({ required: true }) facultades: Facultad[] = [];
  @Input({ required: true }) centros: CentroInterno[] = [];
  @Input() estadisticas: EstadisticasCentrosResponse | null = null;
  @Input({ required: true }) puntoConsulta!: { lon: number; lat: number; etiqueta: string };
  @Input() seleccionandoPunto = false;
  @Input() consultaRango: ConsultaRangoResponse | null = null;
  @Input() cargandoRango = false;
  @Input() consultaRangoFacultad: ConsultaRangoFacultadResponse | null = null;
  @Input() cargandoRangoFacultad = false;

  @Output() cambiarPuntoConsulta = new EventEmitter<{ lon: number; lat: number; etiqueta: string }>();
  @Output() activarSeleccionMapa = new EventEmitter<void>();
  @Output() consultarRango = new EventEmitter<{ lon: number; lat: number; radioM: number }>();
  @Output() consultarRangoFacultad = new EventEmitter<{ facultadId: number; radioM: number }>();
  @Output() seleccionarCentro = new EventEmitter<string>();
  @Output() limpiarMapa = new EventEmitter<void>();

  referencia = 'entrada_cu';
  radioPuntoM = 250;
  facultadId: number | null = null;
  radioFacultadM = 300;

  onReferenciaChange(valor: string): void {
    this.referencia = valor;
    if (valor === 'entrada_cu') {
      this.cambiarPuntoConsulta.emit({
        lon: -63.1966,
        lat: -17.7762,
        etiqueta: 'Entrada Oeste CU (Av. Busch)',
      });
      return;
    }
    if (valor === 'entrada_campus') {
      this.cambiarPuntoConsulta.emit({
        lon: -63.1924,
        lat: -17.7745,
        etiqueta: 'Entrada Principal Campus (2do Anillo)',
      });
      return;
    }
    const ci = this.centros.find((c) => c.codigo === valor);
    if (ci) {
      this.cambiarPuntoConsulta.emit({
        lon: Number(ci.lon.toFixed(6)),
        lat: Number(ci.lat.toFixed(6)),
        etiqueta: `${ci.codigo} — ${ci.nombre}`,
      });
    }
  }

  onBuscarPorRango(): void {
    this.consultarRango.emit({
      lon: this.puntoConsulta.lon,
      lat: this.puntoConsulta.lat,
      radioM: Number(this.radioPuntoM) || 200,
    });
  }

  onBuscarPorFacultad(): void {
    const id =
      this.facultadId ?? this.facultades.find((f) => f.totalCentrosInternos > 0)?.id ?? null;
    if (!id) return;
    this.facultadId = id;
    this.consultarRangoFacultad.emit({
      facultadId: Number(id),
      radioM: Number(this.radioFacultadM) || 300,
    });
  }
}
