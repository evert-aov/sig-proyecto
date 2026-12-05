import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ConsultaAgenteDto } from '../dtos/consulta-agente.dto';
import { AgenteGeminiService, RespuestaAgenteDto } from '../services/agente-gemini.service';

@ApiTags('Asistente IA (Gemini / Vertex AI)')
@Controller('asistente')
export class AgenteGeminiController {
  constructor(private readonly agenteGemini: AgenteGeminiService) {}

  @Get('estado')
  @ApiOperation({ summary: 'Verifica si el agente Gemini/Vertex AI está configurado' })
  obtenerEstado() {
    return this.agenteGemini.obtenerEstado();
  }

  @Post('consultar')
  @ApiOperation({
    summary: 'Consulta en lenguaje natural sobre Centros Internos usando Gemini + herramientas PostGIS/pgRouting',
  })
  consultar(@Body() dto: ConsultaAgenteDto): Promise<RespuestaAgenteDto> {
    return this.agenteGemini.consultar(dto);
  }
}
