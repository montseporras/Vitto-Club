import { Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InvalidImageException } from '../../images/application/invalid-image.exception.js';
import { ImageStorage } from '../../images/domain/port/image-storage.js';
import { CustomerPhotoRepository } from '../domain/port/customer-photo.repository.js';
import { TransactionRunner } from '../domain/port/transaction-runner.js';
import { CustomersService } from './customers.service.js';

export const CUSTOMER_WITHOUT_PHOTO_MESSAGE = 'No tenés foto de perfil.';

// FOTO-PERFIL (contrato S5 §3.5.1 y §3.5.3). No se audita (CA-FP.6).
@Injectable()
export class CustomerPhotoService {
  private readonly logger = new Logger(CustomerPhotoService.name);

  constructor(
    private readonly customersService: CustomersService,
    private readonly photos: CustomerPhotoRepository,
    private readonly imageStorage: ImageStorage,
    private readonly transactionRunner: TransactionRunner,
  ) {}

  // URL firmada que vence a la hora, generada en cada respuesta (S5-23). null sin foto
  async signedUrlOf(customerId: number): Promise<string | null> {
    const publicId = await this.photos.findPublicId(customerId);
    return publicId === null ? null : this.imageStorage.signedUrl(publicId);
  }

  // Valida y sube (400 INVALID_IMAGE antes de subir nada), guarda en una transacción y borra la
  // imagen anterior DESPUÉS del commit. Si la transacción falla, borra la recién subida.
  async upload(customerId: number, file: Buffer | undefined): Promise<string> {
    await this.assertActive(customerId);
    if (!file) throw new InvalidImageException();
    const uploaded = await this.imageStorage.upload(file, {
      folder: 'vitto-club/customers',
      access: 'AUTHENTICATED',
    });

    let previous: string | null;
    try {
      previous = await this.transactionRunner.run(() =>
        this.photos.replacePublicId(customerId, uploaded.publicId),
      );
    } catch (error) {
      await this.discard(uploaded.publicId);
      throw error;
    }
    if (previous !== null) await this.discard(previous);
    return this.imageStorage.signedUrl(uploaded.publicId);
  }

  async remove(customerId: number): Promise<void> {
    await this.assertActive(customerId);
    const previous = await this.transactionRunner.run(async () => {
      const current = await this.photos.replacePublicId(customerId, null);
      if (current === null) throw new NotFoundException(CUSTOMER_WITHOUT_PHOTO_MESSAGE);
      return current;
    });
    await this.discard(previous);
  }

  // §3.3.3: un cliente dado de baja con token vivo recibe 401, como el resto de /customers/me
  private async assertActive(customerId: number): Promise<void> {
    const customer = await this.customersService.findById(customerId);
    if (!customer.isActive()) {
      throw new UnauthorizedException({ message: 'Authentication required', code: 'UNAUTHENTICATED' });
    }
  }

  // Borra una imagen fuera de la transacción: si falla, solo queda en el log (§3.5.1)
  private async discard(publicId: string): Promise<void> {
    try {
      await this.imageStorage.delete(publicId, 'AUTHENTICATED');
    } catch (error) {
      this.logger.error(
        `No se pudo borrar la imagen ${publicId} de Cloudinary`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
