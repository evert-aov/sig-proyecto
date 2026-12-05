import { Injectable } from '@angular/core';
import {
  GeoJSONSource,
  LngLatLike,
  Map as MapLibreMap,
  NavigationControl,
  Popup,
  ScaleControl,
  StyleSpecification,
  setWorkerUrl,
} from 'maplibre-gl';
import { GeoJsonFeature, GeoJsonFeatureCollection } from '../models/sig.models';
import { UAGRM_BOUNDS, UAGRM_RECINTOS_GEOJSON } from '../data/uagrm-recintos';

export type VistaMapa = 'completo' | 'uagrm';

export interface VisorCallbacks {
  onCentroClick: (codigo: string) => void;
  onMapaClick: (lon: number, lat: number) => void;
  isSeleccionandoOrigen?: () => boolean;
}

@Injectable({ providedIn: 'root' })
export class MaplibreEngineService {
  private map: MapLibreMap | null = null;
  private edificioPopup: Popup | null = null;
  private modo3D = false;
  private vistaMapa: VistaMapa = 'completo';
  private mapaBaseActual: 'osm' | 'satelite' = 'osm';
  private mapaCargado = false;
  private readonly fuentesPendientes = new Map<string, GeoJsonFeatureCollection>();

  inicializar(container: HTMLElement, callbacks: VisorCallbacks): void {
    this.destruir();
    setWorkerUrl('/maplibre-gl-worker.mjs');

    const style: StyleSpecification = {
      version: 8,
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: {
        osm: {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          maxzoom: 19,
          attribution: '&copy; OpenStreetMap contributors | SIG UAGRM 2026',
        },
        satelite: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          maxzoom: 19,
          attribution: 'Tiles &copy; Esri World Imagery | SIG UAGRM 2026',
        },
      },
      layers: [
        {
          id: 'uagrm-fondo',
          type: 'background',
          layout: { visibility: 'none' },
          paint: { 'background-color': '#e8edf3' },
        },
        {
          id: 'base-osm',
          type: 'raster',
          source: 'osm',
          minzoom: 0,
          maxzoom: 22,
          layout: { visibility: 'visible' },
        },
        {
          id: 'base-satelite',
          type: 'raster',
          source: 'satelite',
          minzoom: 0,
          maxzoom: 22,
          layout: { visibility: 'none' },
        },
      ],
    };

    const map = new MapLibreMap({
      container,
      style,
      center: [-63.1953, -17.7762],
      zoom: 17.2,
      pitch: 0,
      bearing: 0,
    });
    this.map = map;

    map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new ScaleControl({ maxWidth: 120, unit: 'metric' }), 'bottom-right');

    map.on('load', () => {
      this.registrarFuentesYCapas(callbacks);
      this.mapaCargado = true;
      this.aplicarVistaMapaInterno(false);
      for (const [nombre, fc] of this.fuentesPendientes.entries()) {
        const src = map.getSource(nombre) as GeoJSONSource | undefined;
        src?.setData(fc as never);
      }
    });

    map.on('click', (ev) => {
      const centroFeatures = map.queryRenderedFeatures(ev.point, {
        layers: ['centros-internos-circle', 'consulta-centros-pin'].filter((id) =>
          Boolean(map.getLayer(id)),
        ),
      });
      if (centroFeatures && centroFeatures.length > 0) {
        return;
      }

      if (callbacks.isSeleccionandoOrigen?.()) {
        callbacks.onMapaClick(ev.lngLat.lng, ev.lngLat.lat);
        return;
      }

      const capasEdificios = ['edificios-fill-2d', 'edificios-extrusion-3d'].filter((id) =>
        Boolean(map.getLayer(id)),
      );
      if (capasEdificios.length > 0) {
        const edifFeatures = map.queryRenderedFeatures(ev.point, { layers: capasEdificios });
        const props = edifFeatures?.[0]?.properties;
        if (props) {
          this.mostrarPopupEdificio(map, ev.lngLat, props as Record<string, unknown>);
          return;
        }
      }

      callbacks.onMapaClick(ev.lngLat.lng, ev.lngLat.lat);
    });
  }

  private registrarFuentesYCapas(callbacks: VisorCallbacks): void {
    if (!this.map) return;

    const emptyFc: GeoJsonFeatureCollection = { type: 'FeatureCollection', features: [] };
    const fuentes = [
      'sedes',
      'areas',
      'edificios',
      'vias',
      'puntos-interes',
      'centros-internos',
      'centro-seleccionado',
      'ruta-buffer',
      'ruta',
      'ruta-extremos',
      'ruta-seguridad',
      'consulta-area',
      'consulta-centros',
      'consulta-origen',
      'usuario',
    ];

    for (const id of fuentes) {
      if (!this.map.getSource(id)) {
        this.map.addSource(id, { type: 'geojson', data: emptyFc as never });
      }
    }

    // 0. Recintos UAGRM (solo visibles en vista "Solo UAGRM")
    if (!this.map.getSource('uagrm-recintos')) {
      this.map.addSource('uagrm-recintos', {
        type: 'geojson',
        data: UAGRM_RECINTOS_GEOJSON as never,
      });
    }

    this.map.addLayer({
      id: 'uagrm-recintos-fill',
      type: 'fill',
      source: 'uagrm-recintos',
      layout: { visibility: 'none' },
      paint: {
        'fill-color': '#f7faf2',
        'fill-opacity': 1,
      },
    });

    this.map.addLayer({
      id: 'uagrm-recintos-line',
      type: 'line',
      source: 'uagrm-recintos',
      layout: { visibility: 'none' },
      paint: {
        'line-color': '#64748b',
        'line-width': 1.8,
        'line-dasharray': [4, 2],
      },
    });

    // 1. Sedes
    this.map.addLayer({
      id: 'sedes-line',
      type: 'line',
      source: 'sedes',
      paint: { 'line-color': '#1e40af', 'line-width': 2, 'line-dasharray': [4, 2] },
    });

    // 2. Áreas
    this.map.addLayer({
      id: 'areas-fill',
      type: 'fill',
      source: 'areas',
      paint: {
        'fill-color': ['coalesce', ['get', 'color'], '#82C91E'],
        'fill-opacity': 0.45,
      },
    });

    // 3. Edificios 2D y 3D
    this.map.addLayer({
      id: 'edificios-fill-2d',
      type: 'fill',
      source: 'edificios',
      paint: {
        'fill-color': [
          'case',
          ['boolean', ['get', 'tiene_centro_interno'], false],
          '#fee2e2',
          '#e2e8f0',
        ],
        'fill-outline-color': [
          'case',
          ['boolean', ['get', 'tiene_centro_interno'], false],
          '#cf222e',
          '#475569',
        ],
        'fill-opacity': 0.82,
      },
    });

    this.map.addLayer({
      id: 'edificios-extrusion-3d',
      type: 'fill-extrusion',
      source: 'edificios',
      layout: { visibility: 'none' },
      paint: {
        'fill-extrusion-color': [
          'case',
          ['boolean', ['get', 'tiene_centro_interno'], false],
          '#dc2626',
          '#64748b',
        ],
        'fill-extrusion-height': ['*', ['coalesce', ['get', 'pisos'], 2], 5.5],
        'fill-extrusion-base': 0,
        'fill-extrusion-opacity': 0.9,
        'fill-extrusion-vertical-gradient': true,
      },
    });

    this.map.addLayer({
      id: 'edificios-label',
      type: 'symbol',
      source: 'edificios',
      layout: {
        'text-field': ['get', 'codigo'],
        'text-size': 11,
        'text-font': ['Noto Sans Bold'],
      },
      paint: {
        'text-color': '#526274',
        'text-halo-color': '#ffffff',
        'text-halo-width': 1.5,
      },
    });

    // 4. Vías peatonales (accesibles continuas vs gradas punteadas)
    this.map.addLayer({
      id: 'vias-accesibles-line',
      type: 'line',
      source: 'vias',
      filter: ['==', ['get', 'accesible'], true],
      paint: {
        'line-color': '#937b69',
        'line-width': 1.5,
      },
    });

    this.map.addLayer({
      id: 'vias-gradas-line',
      type: 'line',
      source: 'vias',
      filter: ['==', ['get', 'accesible'], false],
      paint: {
        'line-color': '#707780',
        'line-width': 1.75,
        'line-dasharray': [2, 2],
      },
    });

    // 5. Buffer corredor de seguridad (Turf.js) y línea de ruta (pgRouting)
    this.map.addLayer({
      id: 'ruta-buffer-fill',
      type: 'fill',
      source: 'ruta-buffer',
      paint: { 'fill-color': '#2563eb', 'fill-opacity': 0.14 },
    });

    // 5b. Área de consulta espacial por rango (ST_DWithin)
    this.map.addLayer({
      id: 'consulta-area-fill',
      type: 'fill',
      source: 'consulta-area',
      paint: {
        'fill-color': '#0ea5e9',
        'fill-opacity': 0.18,
      },
    });

    this.map.addLayer({
      id: 'consulta-area-line',
      type: 'line',
      source: 'consulta-area',
      paint: {
        'line-color': '#0284c7',
        'line-width': 2.5,
        'line-dasharray': [4, 2],
      },
    });

    this.map.addLayer({
      id: 'ruta-line',
      type: 'line',
      source: 'ruta',
      paint: { 'line-color': '#1d4ed8', 'line-width': 5.5, 'line-opacity': 0.92 },
    });

    // 6. Puntos de interés
    this.map.addLayer({
      id: 'puntos-interes-circle',
      type: 'circle',
      source: 'puntos-interes',
      paint: {
        'circle-radius': 5.5,
        'circle-color': ['coalesce', ['get', 'color'], '#24292F'],
        'circle-stroke-width': 1.5,
        'circle-stroke-color': '#ffffff',
      },
    });

    // 7. Elementos de seguridad resaltados en la ruta
    this.map.addLayer({
      id: 'ruta-seguridad-circle',
      type: 'circle',
      source: 'ruta-seguridad',
      paint: {
        'circle-radius': 8.5,
        'circle-color': ['coalesce', ['get', 'color'], '#d1242f'],
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#fef08a',
      },
    });

    // 8. Centros Internos (capa protagonista)
    this.map.addLayer({
      id: 'centros-internos-circle',
      type: 'circle',
      source: 'centros-internos',
      paint: {
        'circle-radius': 8.5,
        'circle-color': '#cf222e',
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#ffffff',
      },
    });

    this.map.addLayer({
      id: 'centros-internos-label',
      type: 'symbol',
      source: 'centros-internos',
      layout: {
        'text-field': ['coalesce', ['get', 'unidad_sigla'], ['get', 'codigo']],
        'text-size': 11,
        'text-font': ['Noto Sans Bold'],
        'text-offset': [0, 1.3],
      },
      paint: {
        'text-color': '#991b1b',
        'text-halo-color': '#ffffff',
        'text-halo-width': 1.5,
      },
    });

    // 8b. Centros Internos resaltados dentro del área de consulta espacial
    this.map.addLayer({
      id: 'consulta-centros-halo',
      type: 'circle',
      source: 'consulta-centros',
      paint: {
        'circle-radius': 15,
        'circle-color': '#10b981',
        'circle-opacity': 0.32,
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#047857',
      },
    });

    this.map.addLayer({
      id: 'consulta-centros-pin',
      type: 'circle',
      source: 'consulta-centros',
      paint: {
        'circle-radius': 8,
        'circle-color': '#10b981',
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#ffffff',
      },
    });

    // 8c. Punto de origen / centroide de consulta espacial
    this.map.addLayer({
      id: 'consulta-origen-pin',
      type: 'circle',
      source: 'consulta-origen',
      paint: {
        'circle-radius': 7.5,
        'circle-color': '#0284c7',
        'circle-stroke-width': 3,
        'circle-stroke-color': '#ffffff',
      },
    });

    this.map.addLayer({
      id: 'consulta-origen-label',
      type: 'symbol',
      source: 'consulta-origen',
      layout: {
        'text-field': ['get', 'etiqueta'],
        'text-size': 11,
        'text-font': ['Noto Sans Bold'],
        'text-offset': [0, -1.6],
      },
      paint: {
        'text-color': '#0369a1',
        'text-halo-color': '#ffffff',
        'text-halo-width': 1.8,
      },
    });

    // 8d. Centro Interno seleccionado (halo azul + pin central)
    this.map.addLayer({
      id: 'centro-seleccionado-halo',
      type: 'circle',
      source: 'centro-seleccionado',
      paint: {
        'circle-radius': 18,
        'circle-color': '#175da8',
        'circle-opacity': 0.35,
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#ffffff',
      },
    });

    this.map.addLayer({
      id: 'centro-seleccionado-pin',
      type: 'circle',
      source: 'centro-seleccionado',
      paint: {
        'circle-radius': 9,
        'circle-color': '#175da8',
        'circle-stroke-width': 3,
        'circle-stroke-color': '#ffffff',
      },
    });

    // 8c. Extremos de ruta (Inicio: círculo verde / Destino: pin morado con estrella)
    this.registrarIconoDestino();

    this.map.addLayer({
      id: 'ruta-extremos-circle',
      type: 'circle',
      source: 'ruta-extremos',
      filter: ['==', ['get', 'rol'], 'origen'],
      paint: {
        'circle-radius': 9,
        'circle-color': '#16a34a',
        'circle-stroke-width': 3,
        'circle-stroke-color': '#ffffff',
      },
    });

    this.map.addLayer({
      id: 'ruta-destino-pin',
      type: 'symbol',
      source: 'ruta-extremos',
      filter: ['==', ['get', 'rol'], 'destino'],
      layout: {
        'icon-image': 'destino-pin',
        'icon-size': 1,
        'icon-anchor': 'bottom',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    });

    this.map.addLayer({
      id: 'ruta-extremos-label',
      type: 'symbol',
      source: 'ruta-extremos',
      layout: {
        'text-field': ['get', 'etiqueta'],
        'text-size': 11,
        'text-font': ['Noto Sans Bold'],
        'text-offset': [
          'case',
          ['==', ['get', 'rol'], 'destino'],
          ['literal', [0, -3.3]],
          ['literal', [0, -1.5]],
        ],
        'text-allow-overlap': true,
      },
      paint: {
        'text-color': ['case', ['==', ['get', 'rol'], 'destino'], '#5b21b6', '#15803d'],
        'text-halo-color': '#ffffff',
        'text-halo-width': 1.8,
      },
    });

    // 9. Posición actual del usuario
    this.map.addLayer({
      id: 'usuario-halo',
      type: 'circle',
      source: 'usuario',
      paint: {
        'circle-radius': 16,
        'circle-color': '#0ea5e9',
        'circle-opacity': 0.28,
      },
    });

    this.map.addLayer({
      id: 'usuario-circle',
      type: 'circle',
      source: 'usuario',
      paint: {
        'circle-radius': 8,
        'circle-color': '#0284c7',
        'circle-stroke-width': 3,
        'circle-stroke-color': '#ffffff',
      },
    });

    for (const layerId of ['centros-internos-circle', 'consulta-centros-pin']) {
      this.map.on('mouseenter', layerId, () => {
        if (this.map) this.map.getCanvas().style.cursor = 'pointer';
      });
      this.map.on('mouseleave', layerId, () => {
        if (this.map) this.map.getCanvas().style.cursor = '';
      });
      this.map.on('click', layerId, (ev) => {
        const feat = ev.features?.[0];
        const codigo = feat?.properties?.['codigo'] as string | undefined;
        if (codigo) {
          callbacks.onCentroClick(codigo);
        }
      });
    }

    for (const layerId of ['edificios-fill-2d', 'edificios-extrusion-3d']) {
      this.map.on('mouseenter', layerId, () => {
        if (this.map) this.map.getCanvas().style.cursor = 'pointer';
      });
      this.map.on('mouseleave', layerId, () => {
        if (this.map) this.map.getCanvas().style.cursor = '';
      });
    }
  }

  actualizarFuente<TProps = Record<string, unknown>>(
    nombre: string,
    data: GeoJsonFeatureCollection<TProps> | GeoJsonFeature<TProps> | null,
  ): void {
    const fc = (!data
      ? { type: 'FeatureCollection', features: [] }
      : data.type === 'FeatureCollection'
        ? data
        : { type: 'FeatureCollection', features: [data] }) as GeoJsonFeatureCollection;

    this.fuentesPendientes.set(nombre, fc);

    if (!this.mapaCargado) return;
    const src = this.map?.getSource(nombre) as GeoJSONSource | undefined;
    src?.setData(fc as never);
  }

  setVisibilidadCapa(capaBase: string, visible: boolean): void {
    if (!this.map) return;
    const visibility = visible ? 'visible' : 'none';
    const layerMap: Record<string, string[]> = {
      sedes: ['sedes-line'],
      areas: ['areas-fill'],
      edificios: this.modo3D
        ? ['edificios-extrusion-3d', 'edificios-label']
        : ['edificios-fill-2d', 'edificios-label'],
      vias: ['vias-accesibles-line', 'vias-gradas-line'],
      'puntos-interes': ['puntos-interes-circle'],
      'centros-internos': ['centros-internos-circle', 'centros-internos-label'],
    };
    for (const layerId of layerMap[capaBase] ?? []) {
      if (this.map.getLayer(layerId)) {
        this.map.setLayoutProperty(layerId, 'visibility', visibility);
      }
    }
  }

  alternar3D(activar: boolean): void {
    this.modo3D = activar;
    if (!this.map) return;

    if (this.map.getLayer('edificios-fill-2d')) {
      this.map.setLayoutProperty('edificios-fill-2d', 'visibility', activar ? 'none' : 'visible');
    }
    if (this.map.getLayer('edificios-extrusion-3d')) {
      this.map.setLayoutProperty('edificios-extrusion-3d', 'visibility', activar ? 'visible' : 'none');
    }

    this.map.easeTo({
      pitch: activar ? 55 : 0,
      bearing: activar ? -18 : 0,
      duration: 600,
    });
  }

  cambiarMapaBase(tipo: 'osm' | 'satelite'): void {
    this.mapaBaseActual = tipo;
    if (!this.map || this.vistaMapa === 'uagrm') return;
    if (this.map.getLayer('base-osm')) {
      this.map.setLayoutProperty('base-osm', 'visibility', tipo === 'osm' ? 'visible' : 'none');
    }
    if (this.map.getLayer('base-satelite')) {
      this.map.setLayoutProperty('base-satelite', 'visibility', tipo === 'satelite' ? 'visible' : 'none');
    }
  }

  cambiarVistaMapa(vista: VistaMapa): void {
    this.vistaMapa = vista;
    if (!this.map || !this.mapaCargado) return;
    this.aplicarVistaMapaInterno(true);
  }

  private aplicarVistaMapaInterno(animarCamara: boolean): void {
    if (!this.map) return;
    const soloU = this.vistaMapa === 'uagrm';

    const setVis = (id: string, visible: boolean): void => {
      if (this.map?.getLayer(id)) {
        this.map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
    };

    setVis('uagrm-fondo', soloU);
    setVis('uagrm-recintos-fill', soloU);
    setVis('uagrm-recintos-line', soloU);
    setVis('base-osm', !soloU && this.mapaBaseActual === 'osm');
    setVis('base-satelite', !soloU && this.mapaBaseActual === 'satelite');

    if (soloU) {
      this.map.setMaxBounds(UAGRM_BOUNDS);
      this.map.setMinZoom(15.2);
      if (animarCamara) {
        this.map.fitBounds(UAGRM_BOUNDS, { padding: 24, duration: 700, maxZoom: 16.5 });
      }
    } else {
      this.map.setMaxBounds(null);
      this.map.setMinZoom(0);
    }
  }

  volarA(lon: number, lat: number, zoom = 18.2): void {
    this.map?.flyTo({
      center: [lon, lat] as LngLatLike,
      zoom,
      duration: 850,
    });
  }

  destruir(): void {
    this.edificioPopup?.remove();
    this.edificioPopup = null;
    this.mapaCargado = false;
    this.map?.remove();
    this.map = null;
  }

  private registrarIconoDestino(): void {
    if (!this.map || this.map.hasImage('destino-pin')) return;

    const width = 64;
    const height = 76;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = width / 2;
    const cy = 26;
    const r = 20;

    // Sombra sutil en la base del pin
    ctx.beginPath();
    ctx.ellipse(cx, height - 4, 10, 3.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fill();

    // Silueta tipo gota/marcador (pin clásico de destino)
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.82, Math.PI * 0.18, false);
    ctx.quadraticCurveTo(cx + 12, 48, cx, height - 5);
    ctx.quadraticCurveTo(cx - 12, 48, cx - r * Math.cos(Math.PI * 0.18), cy + r * Math.sin(Math.PI * 0.18));
    ctx.closePath();

    ctx.fillStyle = '#7c3aed';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Estrella blanca de 5 puntas en el centro del pin
    const spikes = 5;
    const outerR = 10.5;
    const innerR = 4.6;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const radius = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    const imageData = ctx.getImageData(0, 0, width, height);
    this.map.addImage('destino-pin', imageData, { pixelRatio: 2 });
  }

  private mostrarPopupEdificio(
    map: MapLibreMap,
    lngLat: LngLatLike,
    props: Record<string, unknown>,
  ): void {
    this.edificioPopup?.remove();

    const root = document.createElement('div');
    root.className = 'edif-popup';

    const head = document.createElement('div');
    head.className = 'edif-popup__head';

    const code = document.createElement('span');
    code.className = 'edif-popup__code';
    code.textContent = String(props['codigo'] ?? '');

    const sede = document.createElement('span');
    sede.className = 'edif-popup__sede';
    sede.textContent = String(props['sede_codigo'] ?? 'UAGRM');

    head.append(code, sede);

    const title = document.createElement('h4');
    title.className = 'edif-popup__title';
    title.textContent = String(props['nombre'] ?? 'Edificio');

    const grid = document.createElement('div');
    grid.className = 'edif-popup__grid';

    const areaVal = props['area_m2'] != null ? `${Number(props['area_m2']).toFixed(1)} m²` : '—';
    const ascVal = props['ascensor'] === true || props['ascensor'] === 'true' ? 'Sí' : 'No';
    const items = [
      `Uso: ${String(props['uso'] ?? '—')}`,
      `Pisos: ${String(props['pisos'] ?? '—')}`,
      `Área: ${areaVal}`,
      `Ascensor: ${ascVal}`,
      `Centros Int.: ${String(props['total_centros_internos'] ?? 0)}`,
    ];
    for (const texto of items) {
      const cell = document.createElement('span');
      cell.textContent = texto;
      grid.appendChild(cell);
    }

    root.append(head, title, grid);

    if (typeof props['descripcion'] === 'string' && props['descripcion'].trim()) {
      const desc = document.createElement('p');
      desc.className = 'edif-popup__desc';
      desc.textContent = props['descripcion'];
      root.appendChild(desc);
    }

    this.edificioPopup = new Popup({ closeButton: true, maxWidth: '290px' })
      .setLngLat(lngLat)
      .setDOMContent(root)
      .addTo(map);
  }
}
