import { Body, Controller, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../seguridad-autenticacion/guards/jwt-auth.guard';
import { ActualizarEdificioDto } from '../dtos/actualizar-edificio.dto';
import { EdificiosService } from '../services/edificios.service';

@ApiTags('Edificios')
@Controller('edificios')
export class EdificiosController {
  constructor(private readonly edificiosService: EdificiosService) {}

  @Patch(':codigo')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar solo datos descriptivos de un edificio (sin modificar su geometría ni ubicación)',
  })
  actualizarDescriptivos(
    @Param('codigo') codigo: string,
    @Body() dto: ActualizarEdificioDto,
  ) {
    return this.edificiosService.actualizarDescriptivos(codigo, dto);
  }
}
