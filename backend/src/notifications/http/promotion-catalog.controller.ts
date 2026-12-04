// PROMO-CATALOGO: ABM de las promociones del local, solo del Administrador (el Cajero y el Cliente reciben 403 por el
// RolesGuard global). Comparte el prefijo /promociones con el envío (PromotionsController): ninguna ruta se pisa.
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_IMAGE_BYTES } from '../../images/domain/image-validation.js';
import { Roles } from '../../shared/security/roles.decorator.js';
import { PromotionCatalogService } from '../application/promotion-catalog.service.js';
import type { PromotionPhotoKind } from '../domain/promotion-catalog.js';
import { toPromotionDto } from './dto/promotion-catalog-response.dto.js';
import { PromotionDto } from './dto/promotion.dto.js';
import { NotificationsExceptionFilter } from './filters/notifications-exception.filter.js';

// Igual que la foto de la recompensa: el límite de multer es 1 byte más que el máximo, así 2 MB exactos pasan y lo
// que se pase lo frena el filtro con el 400 INVALID_IMAGE; el tipo se valida por contenido
const photoInterceptor = () => FileInterceptor('photo', { limits: { fileSize: MAX_IMAGE_BYTES + 1 } });

type UploadedPhoto = { buffer: Buffer } | undefined;

@Controller('promociones')
@Roles('ADMIN')
@UseFilters(NotificationsExceptionFilter)
export class PromotionCatalogController {
  constructor(private readonly catalog: PromotionCatalogService) {}

  // GET /api/promociones: todas menos las eliminadas, la más nueva primero
  @Get()
  async list() {
    return (await this.catalog.list()).map(toPromotionDto);
  }

  // POST /api/promociones: 201 con la promoción, activa. Las fotos se suben después, con su id
  @Post()
  async create(@Body() dto: PromotionDto) {
    return toPromotionDto(await this.catalog.create(dto));
  }

  // PUT /api/promociones/:id: título, descripción y días y horarios
  @Put(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: PromotionDto) {
    return toPromotionDto(await this.catalog.update(id, dto));
  }

  // PATCH /api/promociones/:id/activar y …/inactivar: 409 PROMOTION_INVALID_STATUS si ya está en ese estado
  @Patch(':id/activar')
  async activate(@Param('id', ParseIntPipe) id: number) {
    return toPromotionDto(await this.catalog.changeStatus(id, 'ACTIVE'));
  }

  @Patch(':id/inactivar')
  async deactivate(@Param('id', ParseIntPipe) id: number) {
    return toPromotionDto(await this.catalog.changeStatus(id, 'INACTIVE'));
  }

  // DELETE /api/promociones/:id: 204. Baja lógica
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.catalog.delete(id);
  }

  // PUT /api/promociones/:id/foto-horizontal y …/foto-vertical: multipart/form-data, campo `photo`
  @Put(':id/foto-horizontal')
  @UseInterceptors(photoInterceptor())
  async uploadHorizontal(@Param('id', ParseIntPipe) id: number, @UploadedFile() file: UploadedPhoto) {
    return await this.upload(id, 'HORIZONTAL', file);
  }

  @Put(':id/foto-vertical')
  @UseInterceptors(photoInterceptor())
  async uploadVertical(@Param('id', ParseIntPipe) id: number, @UploadedFile() file: UploadedPhoto) {
    return await this.upload(id, 'VERTICAL', file);
  }

  // DELETE /api/promociones/:id/foto-horizontal y …/foto-vertical: 200 con la promoción; 404 si no tiene esa foto
  @Delete(':id/foto-horizontal')
  async removeHorizontal(@Param('id', ParseIntPipe) id: number) {
    return toPromotionDto(await this.catalog.removePhoto(id, 'HORIZONTAL'));
  }

  @Delete(':id/foto-vertical')
  async removeVertical(@Param('id', ParseIntPipe) id: number) {
    return toPromotionDto(await this.catalog.removePhoto(id, 'VERTICAL'));
  }

  private async upload(id: number, kind: PromotionPhotoKind, file: UploadedPhoto) {
    return toPromotionDto(await this.catalog.uploadPhoto(id, kind, file?.buffer));
  }
}
