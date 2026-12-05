import { Body, Controller, Delete, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../seguridad-autenticacion/guards/jwt-auth.guard';
import { ActualizarCentroInternoDto } from '../dtos/actualizar-centro-interno.dto';
import { CrearCentroInternoDto } from '../dtos/crear-centro-interno.dto';
import { CentrosInternosService } from '../services/centros-internos.service';

@ApiTags('Centros Internos (Grupo 16)')
@Controller('centros-internos')
export class CentrosInternosController {
  constructor(private readonly centrosInternosService: CentrosInternosService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear un nuevo Centro Interno (requiere JWT)' })
  crear(@Body() dto: CrearCentroInternoDto) {
    return this.centrosInternosService.crear(dto);
  }

  @Patch(':codigo')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar datos o ubicación de un Centro Interno (requiere JWT)' })
  actualizar(@Param('codigo') codigo: string, @Body() dto: ActualizarCentroInternoDto) {
    return this.centrosInternosService.actualizar(codigo, dto);
  }

  @Delete(':codigo')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar un Centro Interno (requiere JWT)' })
  eliminar(@Param('codigo') codigo: string) {
    return this.centrosInternosService.eliminar(codigo);
  }
}
