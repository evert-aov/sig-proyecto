import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CatalogoService } from '../../mapa-consulta-espacial/services/catalogo.service';
import { ConsultaCentrosService } from '../../mapa-consulta-espacial/services/consulta-centros.service';
import { ConsultaEspacialService } from '../../mapa-consulta-espacial/services/consulta-espacial.service';
import { RutasService } from '../../enrutamiento-emergencias/services/rutas.service';
import { ConsultaAgenteDto } from '../dtos/consulta-agente.dto';

export interface AccionMapaAgente {
  tipo: 'rango_punto' | 'rango_facultad' | 'enfocar_ci' | 'trazar_ruta';
  lon?: number;
  lat?: number;
  radioM?: number;
  etiqueta?: string;
  facultadId?: number;
  codigoCi?: string;
  soloAccesible?: boolean;
  centros?: Array<{
    id: number;
    codigo: string;
    nombre: string;
    distanciaM: number;
    lon: number;
    lat: number;
  }>;
}

export interface RespuestaAgenteDto {
  respuesta: string;
  modelo: string;
  proveedor: 'vertex' | 'gemini';
  herramientasUsadas: string[];
  centrosMencionados: Array<{
    codigo: string;
    nombre: string;
    facultadSigla: string | null;
    lon: number;
    lat: number;
  }>;
  accionMapa: AccionMapaAgente | null;
}

interface GeminiPart {
  text?: string;
  functionCall?: {
    name: string;
    args?: Record<string, unknown>;
  };
  functionResponse?: {
    name: string;
    response: Record<string, unknown>;
  };
}

interface GeminiContent {
  role: 'user' | 'model' | 'function';
  parts: GeminiPart[];
}

interface GeminiApiResponse {
  candidates?: Array<{
    content?: GeminiContent;
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

const SYSTEM_INSTRUCTION = `Eres el Asistente Geoespacial IA del SIG UAGRM (Universidad Autónoma Gabriel René Moreno, Grupo 16 — Centros Internos).
Tu función es responder consultas en español sobre los Centros Internos (CI), sus facultades, edificios, horarios, presidentes, estadísticas, proximidad espacial (en metros) y rutas peatonales dentro de la UAGRM.

Reglas estrictas:
1. SIEMPRE usa las herramientas disponibles para consultar datos reales de PostGIS/pgRouting. Nunca inventes códigos, cantidades, distancias, horarios, encargados ni ubicaciones.
   - Si preguntan por horario de atención, encargado/presidente, teléfono, servicios, piso, referencia o edificio de cualquier Centro Interno, SIEMPRE llama a 'buscar_centros_internos' primero porque devuelve toda esa información registrada en la base de datos.
2. El sistema usa Datum WGS 84 (EPSG:4326) y sistema métrico (metros y m²).
3. Puntos de referencia conocidos del campus UAGRM:
   - Entrada Oeste CU (Av. Busch): lon -63.1966, lat -17.7762
   - Entrada Principal Campus (2do Anillo): lon -63.1924, lat -17.7745
   Si el usuario pregunta "cerca de mí", "desde mi origen" o no especifica coordenadas, usa el punto de origen del contexto del usuario si está disponible; si no, usa la Entrada Oeste CU (-63.1966, -17.7762) e indícalo brevemente.
4. Responde de forma clara, concisa y estructurada (con viñetas cuando listes varios CI, incluyendo código, nombre, edificio/piso y distancia en metros cuando aplique).
5. Si te preguntan algo fuera del dominio SIG UAGRM / Centros Internos, indica amablemente que estás especializado en consultas sobre los Centros Internos y el campus de la UAGRM.`;

const GEMINI_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'obtener_estadisticas_ci',
        description:
          'Obtiene la cantidad total de Centros Internos registrados en el SIG UAGRM, desglosados por facultad y por sede.',
        parameters: {
          type: 'OBJECT',
          properties: {},
        },
      },
      {
        name: 'buscar_centros_internos',
        description:
          'Busca y obtiene la ficha completa de Centros Internos (horario de atención, encargado/presidente, teléfono, servicios, edificio, piso, referencia interna y coordenadas) por texto libre (nombre, carrera, sigla, código, edificio), sigla de facultad o código de sede.',
        parameters: {
          type: 'OBJECT',
          properties: {
            texto: {
              type: 'STRING',
              description: 'Texto a buscar en nombre, código, carrera o sigla (ej. "Sistemas", "FICCT", "CI-INF").',
            },
            facultadSigla: {
              type: 'STRING',
              description: 'Sigla opcional de la facultad (ej. "FICCT", "FCE", "FCH").',
            },
            sedeCodigo: {
              type: 'STRING',
              description: 'Código opcional de sede (ej. "CU", "CAMPUS").',
            },
          },
        },
      },
      {
        name: 'consultar_ci_en_rango',
        description:
          'Consulta qué Centros Internos se encuentran dentro de un radio X en metros alrededor de una coordenada (lon, lat) usando PostGIS ST_DWithin.',
        parameters: {
          type: 'OBJECT',
          properties: {
            lon: {
              type: 'NUMBER',
              description: 'Longitud WGS 84 del punto de origen (ej. -63.1966).',
            },
            lat: {
              type: 'NUMBER',
              description: 'Latitud WGS 84 del punto de origen (ej. -17.7762).',
            },
            radioM: {
              type: 'NUMBER',
              description: 'Radio de búsqueda en metros (entre 10 y 10000). Por defecto 250.',
            },
            etiqueta: {
              type: 'STRING',
              description: 'Nombre descriptivo del punto de origen para mostrar en el mapa.',
            },
          },
          required: ['lon', 'lat', 'radioM'],
        },
      },
      {
        name: 'consultar_ci_en_rango_facultad',
        description:
          'Consulta cuántos y cuáles Centros Internos están dentro de un radio X en metros a partir de una facultad (calculando el centroide de la facultad y diferenciando CI propios vs de otras facultades).',
        parameters: {
          type: 'OBJECT',
          properties: {
            facultad: {
              type: 'STRING',
              description: 'Nombre o sigla de la facultad (ej. "FICCT", "Ciencias Exactas", "Tecnología").',
            },
            radioM: {
              type: 'NUMBER',
              description: 'Radio de búsqueda en metros (entre 10 y 10000). Por defecto 300.',
            },
          },
          required: ['facultad', 'radioM'],
        },
      },
      {
        name: 'calcular_ruta_a_ci',
        description:
          'Calcula la ruta peatonal más óptima (pgRouting Dijkstra) desde un origen (coordenadas o un Centro Interno origen) hacia un Centro Interno destino.',
        parameters: {
          type: 'OBJECT',
          properties: {
            codigoCi: {
              type: 'STRING',
              description:
                'Código exacto (ej. "M236-CI-SISTEMAS"), sigla (ej. "CI-SIS") o nombre parcial del Centro Interno destino (ej. "Administración de Empresas", "Sistemas").',
            },
            origenCi: {
              type: 'STRING',
              description:
                'Opcional. Si el usuario pide ir DESDE otro Centro Interno (ej. "Sistemas", "CI-SIS"), indícalo aquí en lugar de origenLon/origenLat.',
            },
            origenLon: {
              type: 'NUMBER',
              description: 'Longitud WGS 84 del punto de origen (opcional, usa el origen del usuario por defecto).',
            },
            origenLat: {
              type: 'NUMBER',
              description: 'Latitud WGS 84 del punto de origen (opcional, usa el origen del usuario por defecto).',
            },
            soloAccesible: {
              type: 'BOOLEAN',
              description: 'Si es true, evita gradas y usa solo vías accesibles.',
            },
          },
          required: ['codigoCi'],
        },
      },
    ],
  },
];

@Injectable()
export class AgenteGeminiService {
  private readonly logger = new Logger(AgenteGeminiService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly consultaEspacial: ConsultaEspacialService,
    private readonly consultaCentros: ConsultaCentrosService,
    private readonly catalogo: CatalogoService,
    private readonly rutas: RutasService,
  ) {}

  obtenerEstado(): {
    disponible: boolean;
    modelo: string;
    proveedor: 'vertex' | 'gemini';
  } {
    const apiKey = this.obtenerApiKey();
    const modelo = this.obtenerModelo();
    const proveedor = this.esVertex(apiKey) ? 'vertex' : 'gemini';
    return {
      disponible: Boolean(apiKey),
      modelo,
      proveedor,
    };
  }

  async consultar(dto: ConsultaAgenteDto): Promise<RespuestaAgenteDto> {
    const apiKey = this.obtenerApiKey();
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'El asistente IA no está configurado. Define GEMINI_API_KEY en el backend.',
      );
    }

    const modelo = this.obtenerModelo();
    const proveedor: 'vertex' | 'gemini' = this.esVertex(apiKey) ? 'vertex' : 'gemini';
    const endpoint = this.construirEndpoint(apiKey, modelo);

    const origenDefault = dto.origen ?? {
      lon: -63.1966,
      lat: -17.7762,
      etiqueta: 'Entrada Oeste CU (Av. Busch)',
    };

    const contents: GeminiContent[] = [];
    const historialReciente = (dto.historial ?? []).slice(-8);
    for (const item of historialReciente) {
      if (item.texto?.trim()) {
        contents.push({
          role: item.rol,
          parts: [{ text: item.texto.trim() }],
        });
      }
    }

    const contextoOrigen = `[Contexto actual del mapa — Origen seleccionado: "${origenDefault.etiqueta ?? 'Origen actual'}" en lon=${origenDefault.lon}, lat=${origenDefault.lat}]`;
    contents.push({
      role: 'user',
      parts: [{ text: `${contextoOrigen}\n\nPregunta del usuario: ${dto.mensaje.trim()}` }],
    });

    const herramientasUsadas: string[] = [];
    const centrosMencionadosMap = new Map<
      string,
      { codigo: string; nombre: string; facultadSigla: string | null; lon: number; lat: number }
    >();
    let accionMapa: AccionMapaAgente | null = null;

    const MAX_ROUNDS = 4;
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const data = await this.invocarGemini(endpoint, contents);
      const candidateContent = data.candidates?.[0]?.content;
      const parts = candidateContent?.parts ?? [];

      const functionCalls = parts.filter((p) => Boolean(p.functionCall));
      if (functionCalls.length === 0) {
        const respuestaTexto = parts
          .map((p) => p.text ?? '')
          .join('')
          .trim();

        return {
          respuesta:
            respuestaTexto ||
            'No pude generar una respuesta en este momento. Intenta reformular tu consulta.',
          modelo,
          proveedor,
          herramientasUsadas: [...new Set(herramientasUsadas)],
          centrosMencionados: Array.from(centrosMencionadosMap.values()).slice(0, 12),
          accionMapa,
        };
      }

      // Agregar turno del modelo con sus functionCalls
      contents.push({
        role: 'model',
        parts,
      });

      // Ejecutar cada herramienta contra PostGIS / pgRouting
      const responseParts: GeminiPart[] = [];
      for (const part of functionCalls) {
        const call = part.functionCall!;
        herramientasUsadas.push(call.name);
        const toolResult = await this.ejecutarHerramienta(
          call.name,
          call.args ?? {},
          origenDefault,
          centrosMencionadosMap,
        );
        if (toolResult.accionMapa) {
          accionMapa = toolResult.accionMapa;
        }
        responseParts.push({
          functionResponse: {
            name: call.name,
            response: toolResult.payload,
          },
        });
      }

      contents.push({
        role: 'function',
        parts: responseParts,
      });
    }

    return {
      respuesta:
        'Se completaron varias consultas espaciales, pero no se pudo sintetizar una respuesta final. Intenta una pregunta más específica.',
      modelo,
      proveedor,
      herramientasUsadas: [...new Set(herramientasUsadas)],
      centrosMencionados: Array.from(centrosMencionadosMap.values()).slice(0, 12),
      accionMapa,
    };
  }

  private async ejecutarHerramienta(
    nombre: string,
    args: Record<string, unknown>,
    origenDefault: { lon: number; lat: number; etiqueta?: string },
    centrosMap: Map<
      string,
      { codigo: string; nombre: string; facultadSigla: string | null; lon: number; lat: number }
    >,
  ): Promise<{ payload: Record<string, unknown>; accionMapa?: AccionMapaAgente }> {
    try {
      switch (nombre) {
        case 'obtener_estadisticas_ci': {
          const stats = await this.consultaEspacial.obtenerEstadisticasCentros();
          return { payload: { ok: true, estadisticas: stats } };
        }

        case 'buscar_centros_internos': {
          const texto = typeof args['texto'] === 'string' ? args['texto'].trim() : undefined;
          const facultadSigla =
            typeof args['facultadSigla'] === 'string' ? args['facultadSigla'].trim() : undefined;
          const sedeCodigo =
            typeof args['sedeCodigo'] === 'string' ? args['sedeCodigo'].trim() : undefined;

          const todos = await this.consultaCentros.listar({
            sedeCodigo,
          });

          let filtrados = todos;
          if (facultadSigla) {
            const needle = this.normalizarTexto(facultadSigla);
            filtrados = filtrados.filter(
              (c) =>
                this.normalizarTexto(c.facultadSigla ?? '').includes(needle) ||
                this.normalizarTexto(c.facultadNombre ?? '').includes(needle),
            );
          }

          if (texto) {
            const puntuados = filtrados
              .map((c) => ({ centro: c, score: this.puntuarCoincidenciaCentro(c, texto) }))
              .filter((item) => item.score > 0)
              .sort((a, b) => b.score - a.score);
            filtrados = puntuados.map((item) => item.centro);
          }

          for (const c of filtrados.slice(0, 10)) {
            centrosMap.set(c.codigo, {
              codigo: c.codigo,
              nombre: c.nombre,
              facultadSigla: c.facultadSigla ?? null,
              lon: c.lon,
              lat: c.lat,
            });
          }

          const accionMapa: AccionMapaAgente | undefined =
            filtrados.length === 1
              ? {
                  tipo: 'enfocar_ci',
                  codigoCi: filtrados[0].codigo,
                  lon: filtrados[0].lon,
                  lat: filtrados[0].lat,
                }
              : undefined;

          return {
            payload: {
              ok: true,
              cantidad: filtrados.length,
              centros: filtrados.slice(0, 25).map((c) => ({
                codigo: c.codigo,
                nombre: c.nombre,
                unidadSigla: c.unidadSigla,
                facultadSigla: c.facultadSigla,
                facultadNombre: c.facultadNombre,
                sedeCodigo: c.sedeCodigo,
                edificio: c.edificioCodigo ? `${c.edificioCodigo} (${c.edificioNombre ?? ''})` : null,
                piso: c.piso,
                referencia: c.referencia,
                horario: c.horario,
                encargado: c.encargado,
                telefono: c.telefono,
                servicios: c.servicios,
                lon: c.lon,
                lat: c.lat,
              })),
              ...(filtrados.length === 0
                ? {
                    catalogoDisponible: todos.map((c) => ({
                      codigo: c.codigo,
                      sigla: c.unidadSigla,
                      nombre: c.nombre,
                    })),
                  }
                : {}),
            },
            accionMapa,
          };
        }

        case 'consultar_ci_en_rango': {
          const lon = Number(args['lon'] ?? origenDefault.lon);
          const lat = Number(args['lat'] ?? origenDefault.lat);
          const radioM = Number(args['radioM'] ?? 250);
          const etiqueta =
            typeof args['etiqueta'] === 'string' && args['etiqueta'].trim()
              ? args['etiqueta'].trim()
              : origenDefault.etiqueta ?? 'Punto consultado';

          const res = await this.consultaEspacial.obtenerCentrosEnRango(lon, lat, radioM);
          for (const c of res.centros) {
            centrosMap.set(c.codigo, {
              codigo: c.codigo,
              nombre: c.nombre,
              facultadSigla: c.facultadSigla,
              lon: c.lon,
              lat: c.lat,
            });
          }

          return {
            payload: { ok: true, resultado: res },
            accionMapa: {
              tipo: 'rango_punto',
              lon: res.origen.lon,
              lat: res.origen.lat,
              radioM: res.radioM,
              etiqueta,
              centros: res.centros.map((c) => ({
                id: c.id,
                codigo: c.codigo,
                nombre: c.nombre,
                distanciaM: c.distanciaM,
                lon: c.lon,
                lat: c.lat,
              })),
            },
          };
        }

        case 'consultar_ci_en_rango_facultad': {
          const termino = String(args['facultad'] ?? '').trim().toLowerCase();
          const radioM = Number(args['radioM'] ?? 300);
          const facultades = await this.catalogo.obtenerFacultades();
          const match = facultades.find((f) => {
            const sigla = (f.sigla ?? '').toLowerCase();
            const nombreFac = f.nombre.toLowerCase();
            return (
              (sigla !== '' && (sigla === termino || sigla.includes(termino) || termino.includes(sigla))) ||
              nombreFac === termino ||
              nombreFac.includes(termino)
            );
          });

          if (!match) {
            return {
              payload: {
                ok: false,
                error: `No se encontró la facultad "${String(args['facultad'] ?? '')}".`,
                facultadesDisponibles: facultades.map((f) => ({
                  id: f.id,
                  sigla: f.sigla,
                  nombre: f.nombre,
                })),
              },
            };
          }

          const res = await this.consultaEspacial.obtenerCentrosEnRangoDesdeFacultad(
            match.id,
            radioM,
          );

          for (const c of res.centros) {
            centrosMap.set(c.codigo, {
              codigo: c.codigo,
              nombre: c.nombre,
              facultadSigla: c.facultadSigla,
              lon: c.lon,
              lat: c.lat,
            });
          }

          return {
            payload: { ok: true, resultado: res },
            accionMapa: {
              tipo: 'rango_facultad',
              facultadId: res.facultad.id,
              lon: res.facultad.centroideLon,
              lat: res.facultad.centroideLat,
              radioM: res.radioM,
              etiqueta: `${res.facultad.sigla ?? res.facultad.nombre} (${res.radioM} m)`,
              centros: res.centros.map((c) => ({
                id: c.id,
                codigo: c.codigo,
                nombre: c.nombre,
                distanciaM: c.distanciaM,
                lon: c.lon,
                lat: c.lat,
              })),
            },
          };
        }

        case 'calcular_ruta_a_ci': {
          const entrada = String(args['codigoCi'] ?? '').trim();
          const origenCiTexto = typeof args['origenCi'] === 'string' ? args['origenCi'].trim() : '';
          const soloAccesible = Boolean(args['soloAccesible'] ?? false);

          let oLon = Number(args['origenLon'] ?? origenDefault.lon);
          let oLat = Number(args['origenLat'] ?? origenDefault.lat);
          let origenEtiqueta = origenDefault.etiqueta ?? 'Origen seleccionado';

          if (origenCiTexto) {
            const origenCentro = await this.resolverCentroPorCodigoOSigla(origenCiTexto);
            if (!origenCentro) {
              return {
                payload: {
                  ok: false,
                  error: `No se encontró el Centro Interno de origen "${origenCiTexto}".`,
                },
              };
            }
            oLon = origenCentro.lon;
            oLat = origenCentro.lat;
            origenEtiqueta = `${origenCentro.unidadSigla ?? origenCentro.codigo} — ${origenCentro.nombre}`;
            centrosMap.set(origenCentro.codigo, {
              codigo: origenCentro.codigo,
              nombre: origenCentro.nombre,
              facultadSigla: origenCentro.facultadSigla ?? null,
              lon: origenCentro.lon,
              lat: origenCentro.lat,
            });
          }

          const centro = await this.resolverCentroPorCodigoOSigla(entrada);
          if (!centro) {
            return {
              payload: {
                ok: false,
                error: `No se encontró ningún Centro Interno que coincida con "${entrada}". Usa buscar_centros_internos para ver los códigos exactos.`,
              },
            };
          }

          centrosMap.set(centro.codigo, {
            codigo: centro.codigo,
            nombre: centro.nombre,
            facultadSigla: centro.facultadSigla ?? null,
            lon: centro.lon,
            lat: centro.lat,
          });

          const ruta = await this.rutas.calcular({
            oLon,
            oLat,
            dLon: centro.lon,
            dLat: centro.lat,
            soloAccesible,
            radioM: 50,
          });

          return {
            payload: {
              ok: true,
              origen: {
                etiqueta: origenEtiqueta,
                lon: oLon,
                lat: oLat,
              },
              destino: {
                codigo: centro.codigo,
                nombre: centro.nombre,
                edificio: centro.edificioCodigo,
                piso: centro.piso,
              },
              ruta: {
                encontrada: ruta.encontrada,
                distanciaM: ruta.distancia_m,
                tiempoEstimadoMin: ruta.tiempo_estimado_min,
                soloAccesible,
                mensaje: ruta.mensaje,
              },
            },
            accionMapa: {
              tipo: 'trazar_ruta',
              codigoCi: centro.codigo,
              lon: oLon,
              lat: oLat,
              etiqueta: origenEtiqueta,
              soloAccesible,
            },
          };
        }

        default:
          return { payload: { ok: false, error: `Herramienta desconocida: ${nombre}` } };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error ejecutando herramienta espacial';
      this.logger.warn(`Error en herramienta ${nombre}: ${msg}`);
      return { payload: { ok: false, error: msg } };
    }
  }

  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private extraerTokensClave(texto: string): string[] {
    const stopwords = new Set([
      'centro',
      'interno',
      'estudiantil',
      'ci',
      'de',
      'del',
      'la',
      'el',
      'los',
      'las',
      'en',
      'y',
      'por',
      'para',
      'con',
      'facultad',
      'carrera',
      'ingenieria',
      'ing',
      'licenciatura',
    ]);
    const todos = this.normalizarTexto(texto)
      .split(/[\s-]+/)
      .filter((t) => t.length >= 2);
    const significativos = todos.filter((t) => !stopwords.has(t));
    return significativos.length > 0 ? significativos : todos;
  }

  private puntuarCoincidenciaCentro(
    c: {
      codigo: string;
      nombre: string;
      unidadSigla: string | null;
      alias: string[];
      facultadSigla: string | null;
      facultadNombre: string | null;
      edificioCodigo: string | null;
    },
    consulta: string,
  ): number {
    const normConsulta = this.normalizarTexto(consulta);
    if (!normConsulta) return 0;

    const normCodigo = this.normalizarTexto(c.codigo);
    const normSigla = this.normalizarTexto(c.unidadSigla ?? '');
    const normNombre = this.normalizarTexto(c.nombre);
    const normAliases = c.alias.map((a) => this.normalizarTexto(a));

    if (normCodigo === normConsulta || (normSigla && normSigla === normConsulta)) return 100;
    if (normAliases.includes(normConsulta) || normNombre === normConsulta) return 95;
    if (normNombre.includes(normConsulta) || normCodigo.includes(normConsulta)) return 80;

    const tokens = this.extraerTokensClave(consulta);
    if (tokens.length === 0) return 0;

    const corpus = [
      normCodigo,
      normSigla,
      normNombre,
      ...normAliases,
      this.normalizarTexto(c.facultadSigla ?? ''),
      this.normalizarTexto(c.facultadNombre ?? ''),
      this.normalizarTexto(c.edificioCodigo ?? ''),
    ].join(' ');
    const corpusPalabras = corpus.split(/[\s-]+/).filter(Boolean);

    let coincidencias = 0;
    for (const token of tokens) {
      const raiz = token.length > 4 && token.endsWith('s') ? token.slice(0, -1) : token;
      const match = corpusPalabras.some(
        (p) => p === token || p === raiz || p.startsWith(raiz) || (raiz.length >= 4 && p.includes(raiz)),
      );
      if (match) coincidencias++;
    }

    if (coincidencias === 0) return 0;
    const ratio = coincidencias / tokens.length;
    if (tokens.length >= 2 && ratio < 0.5) return 0;
    return Math.round(ratio * 70) + coincidencias * 5;
  }

  private async resolverCentroPorCodigoOSigla(entrada: string) {
    const limpio = entrada.trim();
    if (!limpio) return null;

    try {
      return await this.consultaCentros.obtenerPorCodigo(limpio.toUpperCase());
    } catch {
      // Fallback tolerante por sigla, alias, tokens o nombre sin tildes
    }

    const todos = await this.consultaCentros.listar({});
    const mejor = todos
      .map((c) => ({ centro: c, score: this.puntuarCoincidenciaCentro(c, limpio) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)[0];

    return mejor?.centro ?? null;
  }

  private async invocarGemini(
    endpoint: string,
    contents: GeminiContent[],
  ): Promise<GeminiApiResponse> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35_000);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            role: 'system',
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents,
          tools: GEMINI_TOOLS,
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 1200,
          },
        }),
      });

      const data = (await response.json()) as GeminiApiResponse;
      if (!response.ok || data.error) {
        const detalle = data.error?.message ?? `HTTP ${response.status}`;
        this.logger.error(`Error Vertex/Gemini API: ${detalle}`);
        throw new ServiceUnavailableException(
          `No se pudo obtener respuesta de Gemini/Vertex AI: ${detalle}`,
        );
      }

      return data;
    } catch (err) {
      if (err instanceof ServiceUnavailableException) {
        throw err;
      }
      const msg = err instanceof Error ? err.message : 'Fallo de red hacia Vertex AI';
      this.logger.error(`Fallo llamando a Gemini/Vertex AI: ${msg}`);
      throw new ServiceUnavailableException(`Error conectando con Vertex AI: ${msg}`);
    } finally {
      clearTimeout(timeout);
    }
  }

  private obtenerApiKey(): string {
    return (
      this.config.get<string>('GEMINI_API_KEY')?.trim() ||
      this.config.get<string>('VERTEX_API_KEY')?.trim() ||
      ''
    );
  }

  private obtenerModelo(): string {
    return this.config.get<string>('GEMINI_MODEL')?.trim() || 'gemini-2.5-flash';
  }

  private esVertex(apiKey: string): boolean {
    const flag = this.config.get<string>('VERTEX_AI')?.trim().toLowerCase();
    if (flag === 'true' || flag === '1') return true;
    if (flag === 'false' || flag === '0') return false;
    // Igual que en sw1/parcial_1/ia: las API keys de Vertex Express comienzan con "AQ."
    return apiKey.startsWith('AQ.') || Boolean(this.config.get<string>('GCP_PROJECT_ID')?.trim());
  }

  private construirEndpoint(apiKey: string, modelo: string): string {
    const keyParam = `key=${encodeURIComponent(apiKey)}`;
    if (this.esVertex(apiKey)) {
      const project = this.config.get<string>('GCP_PROJECT_ID')?.trim();
      const location = this.config.get<string>('GCP_LOCATION')?.trim() || 'us-central1';
      if (project) {
        return `https://${location}-aiplatform.googleapis.com/v1/projects/${encodeURIComponent(project)}/locations/${encodeURIComponent(location)}/publishers/google/models/${encodeURIComponent(modelo)}:generateContent?${keyParam}`;
      }
      // Vertex AI Express Mode (sin ruta de proyecto, autenticado con API key AQ.*)
      return `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(modelo)}:generateContent?${keyParam}`;
    }

    return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent?${keyParam}`;
  }
}
