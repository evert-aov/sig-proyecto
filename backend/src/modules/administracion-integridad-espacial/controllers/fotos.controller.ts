import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../seguridad-autenticacion/guards/jwt-auth.guard';
import { SubirFotoDto } from '../dtos/subir-foto.dto';
import { FotosService } from '../services/fotos.service';

interface MulterMemoryFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

@ApiTags('Fotos')
@Controller('fotos')
export class FotosController {
  constructor(private readonly fotosService: FotosService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        ambienteCodigo: { type: 'string' },
        tipo: { type: 'string', enum: ['fachada', 'puerta', 'interior', 'referencia'] },
        principal: { type: 'boolean' },
        descripcion: { type: 'string' },
        archivo: { type: 'string', format: 'binary' },
      },
      required: ['ambienteCodigo', 'tipo', 'archivo'],
    },
  })
  @UseInterceptors(
    FileInterceptor('archivo', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Subir foto de un Centro Interno bajo ruta CINT/<CODIGO>/<archivo> (requiere JWT)' })
  subir(@Body() dto: SubirFotoDto, @UploadedFile() file: MulterMemoryFile | undefined) {
    if (!file) {
      throw new BadRequestException('Debe adjuntar el archivo de imagen en el campo "archivo".');
    }
    return this.fotosService.subir(dto, {
      originalName: file.originalname,
      mimeType: file.mimetype,
      buffer: file.buffer,
      size: file.size,
    });
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar una foto por ID (requiere JWT)' })
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.fotosService.eliminar(id);
  }
}
