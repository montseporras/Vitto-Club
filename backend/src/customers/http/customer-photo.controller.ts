import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Put,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_IMAGE_BYTES } from '../../images/domain/image-validation.js';
import { CurrentUser } from '../../shared/security/current-user.decorator.js';
import type { CurrentUserData } from '../../shared/security/current-user-data.js';
import { Roles } from '../../shared/security/roles.decorator.js';
import { CustomerPhotoService } from '../application/customer-photo.service.js';
import { CustomerExceptionFilter } from './filters/customers-exception.filter.js';

// FOTO-PERFIL (contrato S5 §3.5.3): solo el Cliente sube y quita la suya (CA-FP.7).
@Controller('customers/me/foto')
@Roles('CUSTOMER')
@UseFilters(CustomerExceptionFilter)
export class CustomerPhotoController {
  constructor(private readonly photos: CustomerPhotoService) {}

  // PUT /api/customers/me/foto: multipart/form-data, campo `photo`. El límite de multer es 1 byte más
  // que el máximo para que 2 MB exactos pasen; lo que se pase lo traduce el filtro a INVALID_IMAGE.
  @Put()
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: MAX_IMAGE_BYTES + 1 } }))
  async upload(
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @CurrentUser() user: CurrentUserData,
  ) {
    const photoUrl = await this.photos.upload(user.customerId as number, file?.buffer);
    return { photoUrl };
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@CurrentUser() user: CurrentUserData): Promise<void> {
    await this.photos.remove(user.customerId as number);
  }
}
