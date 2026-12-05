import {
  Component,
  ElementRef,
  OnInit,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { SigApiService } from '../../../../core/api/sig-api.service';
import {
  AccionMapaAgente,
  EstadoAgenteIA,
} from '../../../../core/models/sig.models';

interface MensajeChat {
  id: number;
  rol: 'user' | 'model';
  texto: string;
  herramientas?: string[];
  centros?: Array<{
    codigo: string;
    nombre: string;
    facultadSigla: string | null;
    lon: number;
    lat: number;
  }>;
  esError?: boolean;
}

@Component({
  selector: 'app-asistente-panel',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './asistente-panel.component.html',
  styleUrl: './asistente-panel.component.scss',
})
export class AsistentePanelComponent implements OnInit {
  private readonly api = inject(SigApiService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly messagesContainer = viewChild<ElementRef<HTMLElement>>('messagesContainer');

  readonly origenActual = input<{ lon: number; lat: number; etiqueta?: string } | null>(null);
  readonly expandido = input(false);
  readonly seleccionarCentro = output<string>();
  readonly accionMapa = output<AccionMapaAgente>();
  readonly toggleExpandir = output<void>();
  readonly cerrar = output<void>();

  readonly estado = signal<EstadoAgenteIA | null>(null);
  readonly cargando = signal(false);
  readonly mensajes = signal<MensajeChat[]>([
    {
      id: 1,
      rol: 'model',
      texto:
        'Hola, soy el Asistente IA del **SIG UAGRM** conectado a **Gemini (Vertex AI)** y **PostGIS**. Pregúntame por ubicaciones de Centros Internos, cantidades por facultad, CI dentro de un rango en metros o rutas peatonales.',
    },
  ]);

  textoInput = '';
  private nextId = 2;

  readonly sugerencias = [
    '¿Cuántos CI hay en el sistema?',
    '¿Qué CI están a menos de 250 m de la Entrada Oeste?',
    '¿Cuántos CI hay en un radio de 300 m desde la FICCT?',
    '¿Cómo llego al CI de Sistemas sin gradas?',
  ];

  ngOnInit(): void {
    void this.cargarEstado();
  }

  private async cargarEstado(): Promise<void> {
    try {
      const est = await firstValueFrom(this.api.obtenerEstadoAgenteIA());
      this.estado.set(est);
    } catch {
      this.estado.set({ disponible: false, modelo: 'gemini-2.5-flash', proveedor: 'vertex' });
    }
  }

  usarSugerencia(pregunta: string): void {
    this.textoInput = pregunta;
    void this.enviar();
  }

  limpiarChat(): void {
    this.mensajes.set([
      {
        id: this.nextId++,
        rol: 'model',
        texto:
          'Conversación reiniciada. ¿Qué deseas consultar sobre los Centros Internos de la UAGRM?',
      },
    ]);
  }

  async enviar(): Promise<void> {
    const texto = this.textoInput.trim();
    if (!texto || this.cargando()) return;

    const historial = this.mensajes()
      .filter((m) => !m.esError)
      .slice(-8)
      .map((m) => ({ rol: m.rol, texto: m.texto }));

    this.mensajes.update((list) => [
      ...list,
      { id: this.nextId++, rol: 'user', texto },
    ]);
    this.textoInput = '';
    this.cargando.set(true);
    this.scrollAlFinal();

    try {
      const origen = this.origenActual();
      const res = await firstValueFrom(
        this.api.consultarAgenteIA({
          mensaje: texto,
          historial,
          origen: origen ?? undefined,
        }),
      );

      this.mensajes.update((list) => [
        ...list,
        {
          id: this.nextId++,
          rol: 'model',
          texto: res.respuesta,
          herramientas: res.herramientasUsadas,
          centros: res.centrosMencionados,
        },
      ]);
      this.scrollAlFinal();

      if (res.accionMapa) {
        this.accionMapa.emit(res.accionMapa);
      }
    } catch (err: unknown) {
      const msg =
        (err as { error?: { message?: string }; message?: string })?.error?.message ||
        (err as { message?: string })?.message ||
        'No se pudo contactar al Asistente IA. Verifica GEMINI_API_KEY en el backend.';
      this.mensajes.update((list) => [
        ...list,
        {
          id: this.nextId++,
          rol: 'model',
          texto: msg,
          esError: true,
        },
      ]);
      this.scrollAlFinal();
    } finally {
      this.cargando.set(false);
    }
  }

  renderizarMarkdown(texto: string): SafeHtml {
    const escapado = texto
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const formatoInline = (linea: string): string =>
      linea
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

    const lineas = escapado.split(/\r?\n/);
    const html: string[] = [];
    let enUl = false;
    let enOl = false;

    const cerrarListas = (): void => {
      if (enUl) {
        html.push('</ul>');
        enUl = false;
      }
      if (enOl) {
        html.push('</ol>');
        enOl = false;
      }
    };

    for (const raw of lineas) {
      const linea = raw.trim();
      if (!linea) {
        cerrarListas();
        continue;
      }

      const headingMatch = linea.match(/^#{1,4}\s+(.+)$/);
      if (headingMatch) {
        cerrarListas();
        html.push(`<h4>${formatoInline(headingMatch[1])}</h4>`);
        continue;
      }

      const ulMatch = linea.match(/^[-*•]\s+(.+)$/);
      if (ulMatch) {
        if (enOl) {
          html.push('</ol>');
          enOl = false;
        }
        if (!enUl) {
          html.push('<ul>');
          enUl = true;
        }
        html.push(`<li>${formatoInline(ulMatch[1])}</li>`);
        continue;
      }

      const olMatch = linea.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        if (enUl) {
          html.push('</ul>');
          enUl = false;
        }
        if (!enOl) {
          html.push('<ol>');
          enOl = true;
        }
        html.push(`<li>${formatoInline(olMatch[1])}</li>`);
        continue;
      }

      cerrarListas();
      html.push(`<p>${formatoInline(linea)}</p>`);
    }

    cerrarListas();
    return this.sanitizer.bypassSecurityTrustHtml(html.join(''));
  }

  etiquetaHerramienta(tool: string): string {
    const mapa: Record<string, string> = {
      obtener_estadisticas_ci: 'PostGIS · Estadísticas CI',
      buscar_centros_internos: 'PostGIS · Catálogo CI',
      consultar_ci_en_rango: 'PostGIS · ST_DWithin',
      consultar_ci_en_rango_facultad: 'PostGIS · Centroide + ST_DWithin',
      calcular_ruta_a_ci: 'pgRouting · Dijkstra',
    };
    return mapa[tool] ?? tool;
  }

  private scrollAlFinal(): void {
    setTimeout(() => {
      const el = this.messagesContainer()?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }, 30);
  }
}
