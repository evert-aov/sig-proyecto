import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SigApiService } from '../api/sig-api.service';
import {
  BusquedaResultado,
  CentroInterno,
  ConsultaRangoFacultadResponse,
  ConsultaRangoResponse,
  EstadisticasCentrosResponse,
  Facultad,
  GeoJsonFeatureCollection,
  LeyendaItem,
  Sede,
} from '../models/sig.models';
import { MaplibreEngineService, VistaMapa } from '../services/maplibre-engine.service';
import { TurfSpatialService } from '../services/turf-spatial.service';

@Injectable({ providedIn: 'root' })
export class MapaStateFacade {
  private readonly api = inject(SigApiService);
  private readonly mapEngine = inject(MaplibreEngineService);
  private readonly turf = inject(TurfSpatialService);

  readonly facultades = signal<Facultad[]>([]);
  readonly sedes = signal<Sede[]>([]);
  readonly leyenda = signal<LeyendaItem[]>([]);
  readonly centrosInternos = signal<CentroInterno[]>([]);
  readonly centroSeleccionado = signal<CentroInterno | null>(null);
  readonly resultadosBusqueda = signal<BusquedaResultado[]>([]);
  readonly estadisticasCentros = signal<EstadisticasCentrosResponse | null>(null);
  readonly consultaRango = signal<ConsultaRangoResponse | null>(null);
  readonly cargandoRango = signal(false);
  readonly consultaRangoFacultad = signal<ConsultaRangoFacultadResponse | null>(null);
  readonly cargandoRangoFacultad = signal(false);
  readonly seleccionandoPuntoConsulta = signal(false);
  readonly puntoConsulta = signal<{ lon: number; lat: number; etiqueta: string }>({
    lon: -63.1966,
    lat: -17.7762,
    etiqueta: 'Entrada Oeste CU (Av. Busch)',
  });

  readonly facultadIdFiltro = signal<number | null>(null);
  readonly sedeCodigoFiltro = signal<string | null>(null);
  readonly soloSinEscaleras = signal(false);
  readonly textoBusqueda = signal('');
  readonly modo3D = signal(false);
  readonly mapaBase = signal<'osm' | 'satelite'>('osm');
  readonly vistaMapa = signal<VistaMapa>('completo');
  readonly cargando = signal(false);

  readonly capasVisibles = signal<Record<string, boolean>>({
    sedes: true,
    areas: true,
    edificios: true,
    vias: true,
    'puntos-interes': true,
    'centros-internos': true,
  });

  readonly totalCentrosFiltrados = computed(() => this.centrosInternos().length);

  async cargarCatalogosIniciales(): Promise<void> {
    this.cargando.set(true);
    try {
      const [facultades, sedes, leyenda, estadisticas] = await Promise.all([
        firstValueFrom(this.api.obtenerFacultades()),
        firstValueFrom(this.api.obtenerSedes()),
        firstValueFrom(this.api.obtenerLeyenda()),
        firstValueFrom(this.api.obtenerEstadisticasCentros()),
      ]);
      this.facultades.set(facultades);
      this.sedes.set(sedes);
      this.leyenda.set(leyenda);
      this.estadisticasCentros.set(estadisticas);
      await this.recargarCapasYCentros();
    } finally {
      this.cargando.set(false);
    }
  }

  async recargarCapasYCentros(): Promise<void> {
    const facultadId = this.facultadIdFiltro();
    const sedeCodigo = this.sedeCodigoFiltro();
    const soloSinEscaleras = this.soloSinEscaleras();

    const [centros, fcCentros, fcEdificios, fcVias, fcPuntos, fcAreas, fcSedes] = await Promise.all([
      firstValueFrom(
        this.api.listarCentrosInternos({
          facultadId,
          sedeCodigo,
          soloSinEscaleras,
          texto: this.textoBusqueda(),
        }),
      ),
      firstValueFrom(
        this.api.obtenerCapa('centros-internos', {
          facultadId,
          sedeCodigo,
          soloAccesible: soloSinEscaleras,
        }),
      ),
      firstValueFrom(this.api.obtenerCapa('edificios', { facultadId, sedeCodigo })),
      firstValueFrom(this.api.obtenerCapa('vias', { sedeCodigo })),
      firstValueFrom(this.api.obtenerCapa('puntos-interes', { sedeCodigo })),
      firstValueFrom(this.api.obtenerCapa('areas', { sedeCodigo })),
      firstValueFrom(this.api.obtenerCapa('sedes', { sedeCodigo })),
    ]);

    this.centrosInternos.set(centros);
    this.actualizarFuenteMapa('sedes', fcSedes);
    this.actualizarFuenteMapa('areas', fcAreas);
    this.actualizarFuenteMapa('edificios', fcEdificios);
    this.actualizarFuenteMapa('vias', fcVias);
    this.actualizarFuenteMapa('puntos-interes', fcPuntos);
    this.actualizarFuenteMapa('centros-internos', fcCentros);
  }

  async seleccionarCentro(codigo: string, centrarMapa = true): Promise<void> {
    const detalle = await firstValueFrom(this.api.obtenerCentroInterno(codigo));
    this.centroSeleccionado.set(detalle);
    this.mapEngine.actualizarFuente('centro-seleccionado', {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [detalle.lon, detalle.lat] },
      properties: { codigo: detalle.codigo, nombre: detalle.nombre },
    });
    if (centrarMapa) {
      this.mapEngine.volarA(detalle.lon, detalle.lat, 18.6);
    }
  }

  limpiarSeleccion(): void {
    this.centroSeleccionado.set(null);
    this.mapEngine.actualizarFuente('centro-seleccionado', null);
  }

  async aplicarFiltros(filtros: {
    facultadId?: number | null;
    sedeCodigo?: string | null;
    soloSinEscaleras?: boolean;
    texto?: string;
  }): Promise<void> {
    if (filtros.facultadId !== undefined) this.facultadIdFiltro.set(filtros.facultadId);
    if (filtros.sedeCodigo !== undefined) this.sedeCodigoFiltro.set(filtros.sedeCodigo);
    if (filtros.soloSinEscaleras !== undefined) this.soloSinEscaleras.set(filtros.soloSinEscaleras);
    if (filtros.texto !== undefined) this.textoBusqueda.set(filtros.texto);

    await this.recargarCapasYCentros();

    if (filtros.sedeCodigo === 'CAMPUS') {
      this.mapEngine.volarA(-63.1926, -17.7784, 17.5);
    } else if (filtros.sedeCodigo === 'CU') {
      this.mapEngine.volarA(-63.1953, -17.7762, 17.2);
    }
  }

  async buscarTextoGlobal(q: string): Promise<void> {
    this.textoBusqueda.set(q);
    if (!q.trim()) {
      this.resultadosBusqueda.set([]);
      await this.recargarCapasYCentros();
      return;
    }
    const res = await firstValueFrom(this.api.buscar(q));
    this.resultadosBusqueda.set(res);
  }

  async seleccionarResultadoBusqueda(item: BusquedaResultado): Promise<void> {
    this.resultadosBusqueda.set([]);
    this.mapEngine.volarA(item.lon, item.lat, 18.5);
    if (item.entidad === 'ambiente') {
      try {
        await this.seleccionarCentro(item.codigo, false);
      } catch {
        // Puede ser otro tipo de ambiente (ej. consultorio)
      }
    }
  }

  toggle3D(): void {
    const next = !this.modo3D();
    this.modo3D.set(next);
    this.mapEngine.alternar3D(next);
  }

  toggleMapaBase(): void {
    const next = this.mapaBase() === 'osm' ? 'satelite' : 'osm';
    this.mapaBase.set(next);
    if (this.vistaMapa() === 'uagrm') {
      this.vistaMapa.set('completo');
      this.mapEngine.cambiarVistaMapa('completo');
    }
    this.mapEngine.cambiarMapaBase(next);
  }

  cambiarVistaMapa(vista: VistaMapa): void {
    if (this.vistaMapa() === vista) return;
    this.vistaMapa.set(vista);
    this.mapEngine.cambiarVistaMapa(vista);
  }

  toggleCapa(capa: string): void {
    const actual = { ...this.capasVisibles() };
    const next = !actual[capa];
    actual[capa] = next;
    this.capasVisibles.set(actual);
    this.mapEngine.setVisibilidadCapa(capa, next);
  }

  async consultarCentrosEnRango(lon: number, lat: number, radioM: number): Promise<void> {
    this.cargandoRango.set(true);
    try {
      const res = await firstValueFrom(this.api.obtenerCentrosEnRango(lon, lat, radioM));
      this.consultaRango.set(res);
      this.dibujarAreaYCentrosConsulta(
        res.origen.lon,
        res.origen.lat,
        res.radioM,
        `Rango ${res.radioM} m (${res.cantidad} CI)`,
        res.centros,
      );
      this.mapEngine.volarA(lon, lat, radioM <= 250 ? 17.4 : radioM <= 600 ? 16.4 : 15.4);
    } catch {
      this.consultaRango.set(null);
      this.limpiarCapasConsulta();
    } finally {
      this.cargandoRango.set(false);
    }
  }

  async consultarCentrosEnRangoFacultad(facultadId: number, radioM: number): Promise<void> {
    this.cargandoRangoFacultad.set(true);
    try {
      const res = await firstValueFrom(this.api.obtenerCentrosEnRangoFacultad(facultadId, radioM));
      this.consultaRangoFacultad.set(res);
      this.dibujarAreaYCentrosConsulta(
        res.facultad.centroideLon,
        res.facultad.centroideLat,
        res.radioM,
        `${res.facultad.sigla || res.facultad.codigo} · ${res.radioM} m (${res.cantidad} CI)`,
        res.centros,
      );
      this.mapEngine.volarA(
        res.facultad.centroideLon,
        res.facultad.centroideLat,
        radioM <= 250 ? 17.4 : radioM <= 600 ? 16.4 : 15.4,
      );
    } catch {
      this.consultaRangoFacultad.set(null);
      this.limpiarCapasConsulta();
    } finally {
      this.cargandoRangoFacultad.set(false);
    }
  }

  limpiarConsultaEspacial(): void {
    this.consultaRango.set(null);
    this.consultaRangoFacultad.set(null);
    this.seleccionandoPuntoConsulta.set(false);
    this.limpiarCapasConsulta();
  }

  mostrarResultadoRangoEnMapa(
    lon: number,
    lat: number,
    radioM: number,
    etiqueta: string,
    centros: Array<{ id: number; codigo: string; nombre: string; distanciaM: number; lon: number; lat: number }>,
  ): void {
    this.dibujarAreaYCentrosConsulta(lon, lat, radioM, etiqueta, centros);
    const zoom = radioM <= 150 ? 17.5 : radioM <= 350 ? 16.5 : 15.6;
    this.mapEngine.volarA(lon, lat, zoom);
  }

  private dibujarAreaYCentrosConsulta(
    lon: number,
    lat: number,
    radioM: number,
    etiqueta: string,
    centros: Array<{ id: number; codigo: string; nombre: string; distanciaM: number; lon: number; lat: number }>,
  ): void {
    const circulo = this.turf.crearCirculoRango(lon, lat, radioM);
    this.mapEngine.actualizarFuente('consulta-area', circulo);
    this.mapEngine.actualizarFuente('consulta-origen', {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lon, lat] },
      properties: { etiqueta },
    });
    this.mapEngine.actualizarFuente('consulta-centros', {
      type: 'FeatureCollection',
      features: centros.map((c) => ({
        type: 'Feature',
        id: c.id,
        geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
        properties: {
          id: c.id,
          codigo: c.codigo,
          nombre: c.nombre,
          distancia_m: c.distanciaM,
        },
      })),
    });
  }

  private limpiarCapasConsulta(): void {
    this.mapEngine.actualizarFuente('consulta-area', null);
    this.mapEngine.actualizarFuente('consulta-origen', null);
    this.mapEngine.actualizarFuente('consulta-centros', null);
  }

  establecerPuntoConsulta(lon: number, lat: number, etiqueta = 'Punto elegido en el mapa'): void {
    const lonFix = Number(lon.toFixed(6));
    const latFix = Number(lat.toFixed(6));
    this.puntoConsulta.set({
      lon: lonFix,
      lat: latFix,
      etiqueta,
    });
    this.seleccionandoPuntoConsulta.set(false);
    this.mapEngine.actualizarFuente('consulta-area', null);
    this.mapEngine.actualizarFuente('consulta-centros', null);
    this.mapEngine.actualizarFuente('consulta-origen', {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lonFix, latFix] },
      properties: { etiqueta: `Origen: ${etiqueta}` },
    });
  }

  private actualizarFuenteMapa(nombre: string, fc: GeoJsonFeatureCollection): void {
    this.mapEngine.actualizarFuente(nombre, fc);
  }
}
