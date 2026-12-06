import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  StyleSpecification,
  setWorkerUrl,
} from 'maplibre-gl';
import { GeolocationService } from '../../../../core/services/geolocation.service';

const DEFAULT_LON = -63.1953;
const DEFAULT_LAT = -17.7762;

@Component({
  selector: 'app-ubicacion-picker',
  standalone: true,
  templateUrl: './ubicacion-picker.component.html',
  styleUrl: './ubicacion-picker.component.scss',
})
export class UbicacionPickerComponent implements AfterViewInit, OnDestroy {
  private readonly geo = inject(GeolocationService);
  private readonly mapHost = viewChild.required<ElementRef<HTMLDivElement>>('mapHost');

  readonly lon = input<number | null>(null);
  readonly lat = input<number | null>(null);
  readonly coordenadasChange = output<{ lon: number; lat: number }>();

  readonly capturandoGps = signal(false);
  readonly estadoGps = signal<string | null>(null);
  readonly errorGps = signal<string | null>(null);
  readonly mapaBase = signal<'osm' | 'satelite'>('osm');

  private map: MapLibreMap | null = null;
  private marker: Marker | null = null;
  private ultimaEmision: { lon: number; lat: number } | null = null;

  constructor() {
    effect(() => {
      const lonVal = this.lon();
      const latVal = this.lat();
      if (!this.map || lonVal == null || latVal == null) return;
      if (
        this.ultimaEmision &&
        Math.abs(this.ultimaEmision.lon - lonVal) < 1e-7 &&
        Math.abs(this.ultimaEmision.lat - latVal) < 1e-7
      ) {
        return;
      }
      this.colocarMarcador(lonVal, latVal, true);
    });
  }

  ngAfterViewInit(): void {
    setWorkerUrl('/maplibre-gl-worker.mjs');

    const startLon = this.lon() ?? DEFAULT_LON;
    const startLat = this.lat() ?? DEFAULT_LAT;

    const style: StyleSpecification = {
      version: 8,
      sources: {
        osm: {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          maxzoom: 19,
        },
        satelite: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          maxzoom: 19,
        },
      },
      layers: [
        {
          id: 'picker-osm',
          type: 'raster',
          source: 'osm',
          layout: { visibility: 'visible' },
        },
        {
          id: 'picker-satelite',
          type: 'raster',
          source: 'satelite',
          layout: { visibility: 'none' },
        },
      ],
    };

    const map = new MapLibreMap({
      container: this.mapHost().nativeElement,
      style,
      center: [startLon, startLat],
      zoom: this.lon() != null && this.lat() != null ? 18 : 16.5,
      attributionControl: false,
    });
    this.map = map;

    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');

    if (this.lon() != null && this.lat() != null) {
      this.colocarMarcador(startLon, startLat, false);
    }

    map.on('click', (ev) => {
      const lon = Number(ev.lngLat.lng.toFixed(6));
      const lat = Number(ev.lngLat.lat.toFixed(6));
      this.colocarMarcador(lon, lat, false);
      this.emitir(lon, lat);
      this.estadoGps.set('Punto ajustado manualmente en el mapa.');
      this.errorGps.set(null);
    });
  }

  async usarMiGps(): Promise<void> {
    if (this.capturandoGps()) return;
    this.capturandoGps.set(true);
    this.errorGps.set(null);
    this.estadoGps.set('Obteniendo señal GPS de alta precisión…');

    try {
      const res = await this.geo.capturarUbicacionCampo();
      if (!res.ok || res.lon == null || res.lat == null) {
        this.estadoGps.set(null);
        this.errorGps.set(res.error ?? 'No se pudo obtener la ubicación.');
        return;
      }

      this.colocarMarcador(res.lon, res.lat, true);
      this.emitir(res.lon, res.lat);
      const prec = res.precisionM ?? '?';
      this.estadoGps.set(
        res.precisionM != null && res.precisionM > 25
          ? `GPS capturado (±${prec} m). Puedes tocar o arrastrar el pin para afinar la puerta exacta.`
          : `GPS capturado con precisión ±${prec} m.`,
      );
    } finally {
      this.capturandoGps.set(false);
    }
  }

  alternarMapaBase(): void {
    const next = this.mapaBase() === 'osm' ? 'satelite' : 'osm';
    this.mapaBase.set(next);
    if (!this.map) return;
    if (this.map.getLayer('picker-osm')) {
      this.map.setLayoutProperty('picker-osm', 'visibility', next === 'osm' ? 'visible' : 'none');
    }
    if (this.map.getLayer('picker-satelite')) {
      this.map.setLayoutProperty(
        'picker-satelite',
        'visibility',
        next === 'satelite' ? 'visible' : 'none',
      );
    }
  }

  private colocarMarcador(lon: number, lat: number, centrar: boolean): void {
    if (!this.map) return;
    if (!this.marker) {
      this.marker = new Marker({ color: '#7c3aed', draggable: true })
        .setLngLat([lon, lat])
        .addTo(this.map);

      this.marker.on('dragend', () => {
        const lngLat = this.marker?.getLngLat();
        if (!lngLat) return;
        const nLon = Number(lngLat.lng.toFixed(6));
        const nLat = Number(lngLat.lat.toFixed(6));
        this.emitir(nLon, nLat);
        this.estadoGps.set('Pin arrastrado manualmente.');
        this.errorGps.set(null);
      });
    } else {
      this.marker.setLngLat([lon, lat]);
    }

    if (centrar) {
      this.map.flyTo({ center: [lon, lat], zoom: 18.2, duration: 600 });
    }
  }

  private emitir(lon: number, lat: number): void {
    this.ultimaEmision = { lon, lat };
    this.coordenadasChange.emit({ lon, lat });
  }

  ngOnDestroy(): void {
    this.marker?.remove();
    this.marker = null;
    this.map?.remove();
    this.map = null;
  }
}
