import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AccionMapaAgente, CentroInterno } from '../../../../core/models/sig.models';
import { GeolocationService } from '../../../../core/services/geolocation.service';
import { MaplibreEngineService } from '../../../../core/services/maplibre-engine.service';
import { MapaStateFacade } from '../../../../core/state/mapa-state.facade';
import { RutasStateFacade } from '../../../../core/state/rutas-state.facade';
import { AsistentePanelComponent } from '../../components/asistente-panel/asistente-panel.component';
import { CentroDetalleComponent } from '../../components/centro-detalle/centro-detalle.component';
import { ConsultasPanelComponent } from '../../components/consultas-panel/consultas-panel.component';
import { FiltrosPanelComponent } from '../../components/filtros-panel/filtros-panel.component';
import { LeyendaPanelComponent } from '../../components/leyenda-panel/leyenda-panel.component';
import { MapaVisorComponent } from '../../components/mapa-visor/mapa-visor.component';
import { RutasPanelComponent } from '../../components/rutas-panel/rutas-panel.component';

type TabSidebar = 'centros' | 'rutas' | 'consultas' | 'leyenda';

@Component({
  selector: 'app-mapa-page',
  standalone: true,
  imports: [
    MapaVisorComponent,
    FiltrosPanelComponent,
    CentroDetalleComponent,
    RutasPanelComponent,
    ConsultasPanelComponent,
    AsistentePanelComponent,
    LeyendaPanelComponent,
  ],
  templateUrl: './mapa-page.component.html',
  styleUrl: './mapa-page.component.scss',
})
export class MapaPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly mapaState = inject(MapaStateFacade);
  readonly rutasState = inject(RutasStateFacade);
  private readonly geo = inject(GeolocationService);
  private readonly mapEngine = inject(MaplibreEngineService);

  readonly tabActiva = signal<TabSidebar>('centros');
  readonly panelMovilAbierto = signal(false);
  readonly iaAbierta = signal(false);
  readonly iaExpandida = signal(false);
  readonly estadoUbicacion = signal<string | null>(null);

  toggleIa(): void {
    this.iaAbierta.update((v) => !v);
  }

  toggleIaExpandida(): void {
    this.iaExpandida.update((v) => !v);
  }

  ngOnInit(): void {
    void this.mapaState.cargarCatalogosIniciales();
    const codigo = this.route.snapshot.queryParamMap.get('centro');
    if (codigo) void this.mapaState.seleccionarCentro(codigo).catch(() => {
      this.estadoUbicacion.set('No se pudo localizar el centro seleccionado.');
    });
  }

  abrirTabMovil(tab: TabSidebar): void {
    if (this.panelMovilAbierto() && this.tabActiva() === tab) {
      this.panelMovilAbierto.set(false);
      return;
    }
    this.tabActiva.set(tab);
    this.panelMovilAbierto.set(true);
  }

  cerrarPanelMovil(): void {
    this.panelMovilAbierto.set(false);
  }

  onCentroClick(codigo: string): void {
    this.panelMovilAbierto.set(false);
    void this.mapaState.seleccionarCentro(codigo, true);
  }

  onMapaClick(coords: { lon: number; lat: number }): void {
    if (this.rutasState.seleccionandoEnMapa()) {
      this.rutasState.establecerOrigenCoordenada(coords.lon, coords.lat);
      if (this.rutasState.destino()) {
        void this.rutasState.calcular();
      }
      return;
    }
    if (this.mapaState.seleccionandoPuntoConsulta()) {
      this.mapaState.establecerPuntoConsulta(coords.lon, coords.lat);
      this.panelMovilAbierto.set(true);
    }
  }

  async onSolicitarGps(): Promise<void> {
    const pos = await this.geo.solicitarUbicacionReal();
    this.mapEngine.actualizarFuente('usuario', {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [pos.lon, pos.lat] },
      properties: { simulada: pos.simulada },
    });
    this.mapEngine.volarA(pos.lon, pos.lat, 18.2);
    this.estadoUbicacion.set(
      pos.simulada
        ? 'GPS real no disponible o sin permiso: usando punto de respaldo UAGRM.'
        : `Ubicación GPS detectada (±${pos.precisionM ?? '?'} m).`,
    );
  }

  onCentrarCampus(sedeCodigo: string): void {
    if (sedeCodigo === 'CAMPUS') {
      this.mapEngine.volarA(-63.1926, -17.7784, 17.6);
    } else {
      this.mapEngine.volarA(-63.1953, -17.7762, 17.2);
    }
  }

  onTrazarRutaACentro(centro: CentroInterno): void {
    this.tabActiva.set('rutas');
    this.panelMovilAbierto.set(true);
    void this.rutasState.trazarHaciaCentro(centro);
  }

  onCalcularRuta(): void {
    void this.rutasState.calcular();
    this.panelMovilAbierto.set(false);
  }

  onActivarSeleccionMapa(): void {
    const next = !this.rutasState.seleccionandoEnMapa();
    this.rutasState.seleccionandoEnMapa.set(next);
    if (next) {
      this.mapaState.seleccionandoPuntoConsulta.set(false);
      this.panelMovilAbierto.set(false);
    }
  }

  onActivarSeleccionConsultaMapa(): void {
    const next = !this.mapaState.seleccionandoPuntoConsulta();
    this.mapaState.seleccionandoPuntoConsulta.set(next);
    if (next) {
      this.rutasState.seleccionandoEnMapa.set(false);
      this.panelMovilAbierto.set(false);
    }
  }

  onAccionMapaAgente(accion: AccionMapaAgente): void {
    if (accion.tipo === 'enfocar_ci' && accion.codigoCi) {
      void this.mapaState.seleccionarCentro(accion.codigoCi, true);
      return;
    }

    if (
      (accion.tipo === 'rango_punto' || accion.tipo === 'rango_facultad') &&
      accion.lon != null &&
      accion.lat != null &&
      accion.radioM != null
    ) {
      this.mapaState.mostrarResultadoRangoEnMapa(
        accion.lon,
        accion.lat,
        accion.radioM,
        accion.etiqueta ?? `Rango ${accion.radioM} m`,
        accion.centros ?? [],
      );
      return;
    }

    if (accion.tipo === 'trazar_ruta' && accion.codigoCi) {
      const ci = this.mapaState.centrosInternos().find((c) => c.codigo === accion.codigoCi);
      if (ci) {
        if (accion.lon != null && accion.lat != null) {
          this.rutasState.establecerOrigenCoordenada(
            accion.lon,
            accion.lat,
            accion.etiqueta ?? this.rutasState.origen().etiqueta,
          );
        }
        this.rutasState.soloAccesible.set(Boolean(accion.soloAccesible));
        void this.rutasState.trazarHaciaCentro(ci);
      }
    }
  }
}
