import { DecimalPipe } from '@angular/common';
import {
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CentroInterno, EdificioResumen, FotoResumen } from '../../../../core/models/sig.models';
import { AdminStateFacade } from '../../../../core/state/admin-state.facade';
import { AuthStateFacade } from '../../../../core/state/auth-state.facade';

import { CamaraCapturaComponent } from './camara-captura.component';
import { FotosCentroComponent } from './fotos-centro.component';
import { UbicacionPickerComponent } from './ubicacion-picker.component';

type UsoEdificio = 'academico' | 'administrativo' | 'servicios' | 'deportivo' | 'mixto';

interface FotoPendiente {
  id: number;
  tipo: FotoResumen['tipo'];
  archivo: File;
  previewUrl: string;
}

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [
    FormsModule,
    DecimalPipe,
    RouterLink,
    FotosCentroComponent,
    UbicacionPickerComponent,
    CamaraCapturaComponent,
  ],
  templateUrl: './admin-page.component.html',
  styleUrl: './admin-page.component.scss',
})
export class AdminPageComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthStateFacade);
  readonly admin = inject(AdminStateFacade);

  readonly tab = signal<'centros' | 'edificios' | 'superficies' | 'qa'>('centros');

  readonly busqueda = signal('');
  readonly resultados = computed(() => {
    const palabras = this.normalizar(this.busqueda()).trim().split(/\s+/);
    return this.admin.centros().filter(c => {
      const texto = this.normalizar([c.nombre, c.codigo, ...(c.alias ?? []), c.facultadNombre, c.facultadSigla,
        c.edificioNombre, this.modulo(c), c.edificioCodigo].join(' '));
      return palabras.every(palabra => texto.includes(palabra));
    });
  });
  mostrarAcceso = false;
  editando = false;
  correo = '';
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly injector = inject(Injector);

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  modulo(c: CentroInterno): string {
    return c.edificioCodigo?.replace(/^M(\d+)$/i, 'Módulo $1') || c.edificioNombre || c.sedeNombre || 'Ubicación sin registrar';
  }

  get ficha(): CentroInterno | undefined {
    return this.admin.centros().find(c => c.codigo === this.centroSeleccionado);
  }

  private enfocar(selector: string): void {
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(), { injector: this.injector });
  }

  password = '';

  centro: ReturnType<AdminPageComponent['datosCentro']> | null = null;
  centroSeleccionado: string | null = null;
  tipoFotoPendiente: FotoResumen['tipo'] = 'puerta';
  readonly fotosPendientes = signal<FotoPendiente[]>([]);
  readonly guardandoCentro = signal(false);
  private nextFotoPendienteId = 1;

  private datosCentro(c?: CentroInterno) {
    return {
      codigo: c?.codigo ?? '',
      nombre: c?.nombre ?? '',
      piso: c?.piso ?? 0,
      referencia: c?.referencia ?? '',
      encargado: c?.encargado ?? '',
      telefono: c?.telefono ?? '',
      horario: c?.horario ?? '',
      serviciosTexto: (c?.servicios ?? []).join(', '),
      unidadCodigo: c?.unidadCodigo ?? '',
      edificioCodigo: c?.edificioCodigo ?? '',
      lon: c?.lon ?? null,
      lat: c?.lat ?? null,
    };
  }

  abrirCentro(c?: CentroInterno, editar = false): void {
    this.admin.limpiarMensajes();
    this.limpiarFotosPendientes();
    this.centroSeleccionado = c?.codigo ?? null;
    this.centro = this.datosCentro(c);
    this.editando = !c || editar;
    this.enfocar(".titulo-ficha");
  }

  cerrarCentro(): void {
    this.limpiarFotosPendientes();
    const codigo = this.centroSeleccionado;
    this.enfocar(codigo && this.resultados().some(c => c.codigo === codigo)
      ? `[data-centro="${CSS.escape(codigo)}"]` : '#buscar-centro');
    this.editando = false;
    this.centroSeleccionado = null;
    this.centro = null;
  }

  ngOnDestroy(): void {
    this.limpiarFotosPendientes();
  }

  onCoordenadasPicker(coords: { lon: number; lat: number }): void {
    if (!this.centro) return;
    this.centro.lon = coords.lon;
    this.centro.lat = coords.lat;
  }

  centrarEnEdificioSeleccionado(): void {
    if (!this.centro?.edificioCodigo) return;
    const edif = this.admin.edificios().find((e) => e.codigo === this.centro?.edificioCodigo);
    if (edif?.lon != null && edif.lat != null) {
      this.centro.lon = Number(edif.lon.toFixed(6));
      this.centro.lat = Number(edif.lat.toFixed(6));
    }
  }

  agregarFotoPendiente(archivo: File): void {
    const previewUrl = URL.createObjectURL(archivo);
    this.fotosPendientes.update((lista) => [
      ...lista,
      {
        id: this.nextFotoPendienteId++,
        tipo: this.tipoFotoPendiente,
        archivo,
        previewUrl,
      },
    ]);
  }

  quitarFotoPendiente(id: number): void {
    const objetivo = this.fotosPendientes().find((f) => f.id === id);
    if (objetivo) {
      URL.revokeObjectURL(objetivo.previewUrl);
    }
    this.fotosPendientes.update((lista) => lista.filter((f) => f.id !== id));
  }

  private limpiarFotosPendientes(): void {
    for (const foto of this.fotosPendientes()) {
      URL.revokeObjectURL(foto.previewUrl);
    }
    this.fotosPendientes.set([]);
  }

  // Edición descriptiva de edificio (sin modificar geometría)
  edifEditCodigo: string | null = null;
  edifEditSede = '';
  edifEditAreaM2: number | null = null;
  edifEditNombre = '';
  edifEditAliasTexto = '';
  edifEditUso: UsoEdificio = 'academico';
  edifEditPisos = 1;
  edifEditAscensor = false;
  edifEditDescripcion = '';

  // Consultas espaciales de Centros Internos (ST_DWithin)
  rangoReferencia = 'entrada_cu';
  rangoLon = -63.1966;
  rangoLat = -17.7762;
  rangoMetros = 250;
  facultadRangoId: number | null = null;
  facultadRangoMetros = 300;

  async ngOnInit(): Promise<void> {
    await this.auth.restaurarSesion();
    await this.admin.cargarTodo(this.auth.autenticado());
  }

  async onLogin(): Promise<void> {
    if (await this.auth.login(this.correo, this.password)) {
      this.password = '';
      this.mostrarAcceso = false;
      await this.admin.cargarTodo();
    }
  }

  onEdificioChange(codigo: string): void {
    if (!this.centro) return;
    // Solo autocompletar coordenadas si todavía no se capturó GPS ni punto en mapa
    if (this.centro.lon != null && this.centro.lat != null) return;
    const edif = this.admin.edificios().find((e) => e.codigo === codigo);
    if (edif?.lon != null && edif.lat != null) {
      this.centro.lon = Number(edif.lon.toFixed(6));
      this.centro.lat = Number(edif.lat.toFixed(6));
    }
  }

  async guardarCentro(): Promise<void> {
    const c = this.centro;
    if (!c || !this.auth.autenticado() || c.lon == null || c.lat == null || this.guardandoCentro()) {
      return;
    }

    const codigoNormalizado = c.codigo.trim().toUpperCase().replace(/\s+/g, '-');
    c.codigo = codigoNormalizado;

    const { serviciosTexto, lon, lat, ...campos } = c;
    const datos = {
      ...campos,
      lon,
      lat,
      servicios: serviciosTexto.split(',').map((s) => s.trim()).filter(Boolean),
    };

    this.guardandoCentro.set(true);
    try {
      if (this.centroSeleccionado) {
        const { codigo: _codigo, ...datosEdicion } = datos;
        await this.admin.actualizarCentro(this.centroSeleccionado, datosEdicion);
        return;
      }

      const fotosPorSubir = [...this.fotosPendientes()];
      if ((await this.admin.crearCentro(datos)) && this.centro === c) {
        let subidasOk = 0;
        let principalAsignada = false;
        for (const f of fotosPorSubir) {
          const esPrincipal = !principalAsignada && (f.tipo === 'puerta' || fotosPorSubir.length === 1);
          const ok = await this.admin.subirFoto(
            codigoNormalizado,
            f.tipo,
            esPrincipal,
            f.archivo,
            false,
          );
          if (ok) {
            subidasOk++;
            if (esPrincipal) principalAsignada = true;
          }
        }

        if (fotosPorSubir.length > 0) {
          await this.admin.cargarTodo();
          this.admin.mensajeOk.set(
            `Centro Interno ${codigoNormalizado} registrado con ${subidasOk} de ${fotosPorSubir.length} foto(s).`,
          );
        }

        this.limpiarFotosPendientes();
        const creado = this.admin.centros().find((item) => item.codigo === codigoNormalizado);
        if (creado) {
          this.centroSeleccionado = creado.codigo;
          this.centro = this.datosCentro(creado);
        } else {
          this.cerrarCentro();
        }
      }
    } finally {
      this.guardandoCentro.set(false);
    }
  }

  async eliminarCentro(codigo: string): Promise<void> {
    await this.admin.eliminarCentro(codigo);
    if (this.centroSeleccionado === codigo && !this.admin.centros().some((c) => c.codigo === codigo)) {
      this.cerrarCentro();
    }
  }

  seleccionarEdificioParaEditar(e: EdificioResumen): void {
    this.admin.limpiarMensajes();
    this.edifEditCodigo = e.codigo;
    this.edifEditSede = e.sedeCodigo;
    this.edifEditAreaM2 = e.areaM2;
    this.edifEditNombre = e.nombre;
    this.edifEditAliasTexto = (e.alias ?? []).join(', ');
    this.edifEditUso = (e.uso as UsoEdificio) || 'academico';
    this.edifEditPisos = e.pisos;
    this.edifEditAscensor = e.ascensor;
    this.edifEditDescripcion = e.descripcion ?? '';
  }

  cancelarEdicionEdificio(): void {
    this.edifEditCodigo = null;
  }

  async onGuardarEdificio(): Promise<void> {
    if (!this.edifEditCodigo) return;
    const alias = this.edifEditAliasTexto
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await this.admin.actualizarEdificio(this.edifEditCodigo, {
      nombre: this.edifEditNombre,
      alias,
      uso: this.edifEditUso,
      pisos: Number(this.edifEditPisos),
      ascensor: Boolean(this.edifEditAscensor),
      descripcion: this.edifEditDescripcion.trim() || null,
    });
  }

  consultarAmbientesEnSede(sedeCodigo: string): void {
    void this.admin.obtenerAmbientesPorSede(sedeCodigo);
  }

  onReferenciaRangoChange(valor: string): void {
    this.rangoReferencia = valor;
    if (valor === 'entrada_cu') {
      this.rangoLon = -63.1966;
      this.rangoLat = -17.7762;
      return;
    }
    if (valor === 'entrada_campus') {
      this.rangoLon = -63.1924;
      this.rangoLat = -17.7745;
      return;
    }
    const ci = this.admin.centros().find((c) => c.codigo === valor);
    if (ci) {
      this.rangoLon = Number(ci.lon.toFixed(6));
      this.rangoLat = Number(ci.lat.toFixed(6));
    }
  }

  onConsultarRango(): void {
    void this.admin.consultarCentrosEnRango(
      Number(this.rangoLon),
      Number(this.rangoLat),
      Number(this.rangoMetros),
    );
  }

  onConsultarRangoFacultad(): void {
    const id = this.facultadRangoId ?? this.admin.facultades().find((f) => f.totalCentrosInternos > 0)?.id ?? null;
    if (!id) return;
    this.facultadRangoId = id;
    void this.admin.consultarCentrosEnRangoFacultad(Number(id), Number(this.facultadRangoMetros));
  }
}
