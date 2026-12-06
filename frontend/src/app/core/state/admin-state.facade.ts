import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CrearCentroPayload, SigApiService } from '../api/sig-api.service';
import {
  ActualizarEdificioPayload,
  AmbienteEnSedeProps,
  CentroInterno,
  ConsultaRangoFacultadResponse,
  ConsultaRangoResponse,
  EdificioResumen,
  EstadisticasCentrosResponse,
  Facultad,
  GeoJsonFeature,
  QaTopologica,
  ResumenSuperficieSede,
  Sede,
  UnidadCentro,
} from '../models/sig.models';

@Injectable({ providedIn: 'root' })
export class AdminStateFacade {
  private readonly api = inject(SigApiService);

  readonly centros = signal<CentroInterno[]>([]);
  readonly edificios = signal<EdificioResumen[]>([]);
  readonly unidades = signal<UnidadCentro[]>([]);
  readonly facultades = signal<Facultad[]>([]);
  readonly sedes = signal<Sede[]>([]);
  readonly resumenEspacial = signal<ResumenSuperficieSede[]>([]);
  readonly estadisticasCentros = signal<EstadisticasCentrosResponse | null>(null);
  readonly qaTopologica = signal<QaTopologica | null>(null);
  readonly sedeConsultaEspacial = signal<string | null>(null);
  readonly ambientesEnSede = signal<GeoJsonFeature<AmbienteEnSedeProps>[]>([]);
  readonly cargandoAmbientesSede = signal(false);
  readonly consultaRango = signal<ConsultaRangoResponse | null>(null);
  readonly cargandoRango = signal(false);
  readonly consultaRangoFacultad = signal<ConsultaRangoFacultadResponse | null>(null);
  readonly cargandoRangoFacultad = signal(false);

  readonly cargando = signal(false);
  readonly mensajeOk = signal<string | null>(null);
  readonly mensajeError = signal<string | null>(null);

  async cargarTodo(incluirGestion = true): Promise<void> {
    this.cargando.set(true);
    try {
      if (!incluirGestion) {
        this.centros.set(await firstValueFrom(this.api.listarCentrosInternos()));
        return;
      }
      const [centros, edificios, unidades, facultades, sedes, resumen, estadisticas, qa] = await Promise.all([
        firstValueFrom(this.api.listarCentrosInternos()),
        firstValueFrom(this.api.obtenerEdificios()),
        firstValueFrom(this.api.obtenerUnidadesCentro()),
        firstValueFrom(this.api.obtenerFacultades()),
        firstValueFrom(this.api.obtenerSedes()),
        firstValueFrom(this.api.obtenerResumenEspacial()),
        firstValueFrom(this.api.obtenerEstadisticasCentros()),
        firstValueFrom(this.api.obtenerQaTopologica()),
      ]);
      this.centros.set(centros);
      this.edificios.set(edificios);
      this.unidades.set(unidades);
      this.facultades.set(facultades);
      this.sedes.set(sedes);
      this.resumenEspacial.set(resumen);
      this.estadisticasCentros.set(estadisticas);
      this.qaTopologica.set(qa);
    } catch (err: unknown) {
      this.mensajeError.set(this.extraerError(err));
    } finally {
      this.cargando.set(false);
    }
  }

  async crearCentro(payload: CrearCentroPayload): Promise<boolean> {
    this.limpiarMensajes();
    try {
      await firstValueFrom(this.api.crearCentroInterno(payload));
      this.mensajeOk.set(`Centro Interno ${payload.codigo} creado correctamente.`);
      await this.cargarTodo();
      return true;
    } catch (err: unknown) {
      this.mensajeError.set(this.extraerError(err));
      return false;
    }
  }

  async actualizarCentro(codigo: string, datos: Partial<CrearCentroPayload>): Promise<void> {
    this.limpiarMensajes();
    try {
      const actualizado = await firstValueFrom(this.api.actualizarCentroInterno(codigo, datos));
      this.centros.update((centros) => centros.map((c) => c.codigo === codigo ? actualizado : c));
      this.mensajeOk.set(`Centro Interno ${codigo} actualizado correctamente.`);
      await this.cargarTodo();
    } catch (err: unknown) {
      this.mensajeError.set(this.extraerError(err));
    }
  }

  async eliminarCentro(codigo: string): Promise<void> {
    this.limpiarMensajes();
    try {
      await firstValueFrom(this.api.eliminarCentroInterno(codigo));
      this.mensajeOk.set(`Centro Interno ${codigo} eliminado.`);
      await this.cargarTodo();
    } catch (err: unknown) {
      this.mensajeError.set(this.extraerError(err));
    }
  }

  async actualizarEdificio(codigo: string, payload: ActualizarEdificioPayload): Promise<boolean> {
    this.limpiarMensajes();
    try {
      await firstValueFrom(this.api.actualizarEdificio(codigo, payload));
      this.mensajeOk.set(`Edificio ${codigo} actualizado correctamente.`);
      await this.cargarTodo();
      return true;
    } catch (err: unknown) {
      this.mensajeError.set(this.extraerError(err));
      return false;
    }
  }

  async subirFoto(
    ambienteCodigo: string,
    tipo: 'fachada' | 'puerta' | 'interior' | 'referencia',
    principal: boolean,
    archivo: File,
    recargar = true,
  ): Promise<boolean> {
    this.limpiarMensajes();
    const form = new FormData();
    form.append('ambienteCodigo', ambienteCodigo);
    form.append('tipo', tipo);
    form.append('principal', String(principal));
    form.append('archivo', archivo);
    try {
      await firstValueFrom(this.api.subirFoto(form));
      if (recargar) {
        this.mensajeOk.set(`Foto subida bajo CINT/${ambienteCodigo}.`);
        await this.cargarTodo();
      }
      return true;
    } catch (err: unknown) {
      this.mensajeError.set(this.extraerError(err));
      return false;
    }
  }

  async obtenerAmbientesPorSede(sedeCodigo: string): Promise<void> {
    this.limpiarMensajes();
    this.sedeConsultaEspacial.set(sedeCodigo);
    this.cargandoAmbientesSede.set(true);
    try {
      const geojson = await firstValueFrom(this.api.obtenerAmbientesEnSede(sedeCodigo));
      this.ambientesEnSede.set(geojson.features ?? []);
    } catch (err: unknown) {
      this.ambientesEnSede.set([]);
      this.mensajeError.set(this.extraerError(err));
    } finally {
      this.cargandoAmbientesSede.set(false);
    }
  }

  limpiarAmbientesEnSede(): void {
    this.sedeConsultaEspacial.set(null);
    this.ambientesEnSede.set([]);
  }

  async consultarCentrosEnRango(lon: number, lat: number, radioM: number): Promise<void> {
    this.limpiarMensajes();
    this.cargandoRango.set(true);
    try {
      const res = await firstValueFrom(this.api.obtenerCentrosEnRango(lon, lat, radioM));
      this.consultaRango.set(res);
    } catch (err: unknown) {
      this.consultaRango.set(null);
      this.mensajeError.set(this.extraerError(err));
    } finally {
      this.cargandoRango.set(false);
    }
  }

  async consultarCentrosEnRangoFacultad(facultadId: number, radioM: number): Promise<void> {
    this.limpiarMensajes();
    this.cargandoRangoFacultad.set(true);
    try {
      const res = await firstValueFrom(this.api.obtenerCentrosEnRangoFacultad(facultadId, radioM));
      this.consultaRangoFacultad.set(res);
    } catch (err: unknown) {
      this.consultaRangoFacultad.set(null);
      this.mensajeError.set(this.extraerError(err));
    } finally {
      this.cargandoRangoFacultad.set(false);
    }
  }

  limpiarMensajes(): void {
    this.mensajeOk.set(null);
    this.mensajeError.set(null);
  }

  private extraerError(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'error' in err) {
      const inner = (err as { error?: { message?: string | string[] } }).error;
      if (Array.isArray(inner?.message)) return inner.message.join(', ');
      if (typeof inner?.message === 'string') return inner.message;
    }
    return 'No se pudo completar la operación.';
  }
}
