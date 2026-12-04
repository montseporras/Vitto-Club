// PROMO-CATALOGO: alta, edición, activar/inactivar, baja y fotos de las promociones del local, y la lista que ve el
// Cliente. No se audita (pedido de Denise, 04/12/2026). Las fotos se suben a Cloudinary antes de la transacción y la
// anterior se borra después del commit, igual que la foto de la recompensa (US-34).
import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InvalidImageException } from '../../images/application/invalid-image.exception.js';
import { ImageStorage } from '../../images/domain/port/image-storage.js';
import { PromotionRepository } from '../domain/port/promotion.repository.js';
import { TransactionRunner } from '../domain/port/transaction-runner.js';
import {
  normalizePromotionFields,
  photoOf,
  PROMOTION_INVALID_STATUS,
  PROMOTION_NOT_FOUND,
  PROMOTION_WITHOUT_PHOTO,
  statusChangeError,
  type PromotionPhotoKind,
  type PromotionRecord,
  type PromotionStatus,
} from '../domain/promotion-catalog.js';

export type PromotionInput = { title: string; description: string; schedule?: string | null };

@Injectable()
export class PromotionCatalogService {
  private readonly logger = new Logger(PromotionCatalogService.name);

  constructor(
    private readonly promotions: PromotionRepository,
    private readonly imageStorage: ImageStorage,
    private readonly transactionRunner: TransactionRunner,
  ) {}

  // Administrador: todas las que no están dadas de baja, la más nueva primero
  async list(): Promise<PromotionRecord[]> {
    return await this.promotions.findAll();
  }

  // Cliente: solo las activas, en el mismo orden
  async listActive(): Promise<PromotionRecord[]> {
    return await this.promotions.findAll('ACTIVE');
  }

  // Nace activa: el Cliente la ve enseguida
  async create(input: PromotionInput): Promise<PromotionRecord> {
    return await this.promotions.create(normalizePromotionFields(input));
  }

  async update(id: number, input: PromotionInput): Promise<PromotionRecord> {
    return await this.transactionRunner.run(async () => {
      await this.lockOrFail(id);
      return await this.promotions.update(id, normalizePromotionFields(input));
    });
  }

  async changeStatus(id: number, next: PromotionStatus): Promise<PromotionRecord> {
    return await this.transactionRunner.run(async () => {
      const current = await this.lockOrFail(id);
      const error = statusChangeError(current.status, next);
      if (error) throw new ConflictException({ message: error, code: PROMOTION_INVALID_STATUS });
      return await this.promotions.updateStatus(id, next);
    });
  }

  // Baja lógica. Los envíos programados que ya estaban cargados no se tocan: se cancelan aparte, si hace falta
  async delete(id: number, now: Date = new Date()): Promise<void> {
    const current = await this.transactionRunner.run(async () => {
      const locked = await this.lockOrFail(id);
      await this.promotions.markDeleted(id, now);
      return locked;
    });
    for (const kind of ['HORIZONTAL', 'VERTICAL'] as const) {
      const { publicId } = photoOf(current, kind);
      if (publicId !== null) await this.discardImage(publicId);
    }
  }

  // Sube o reemplaza una de las dos fotos y devuelve la promoción actualizada
  async uploadPhoto(id: number, kind: PromotionPhotoKind, file: Buffer | undefined): Promise<PromotionRecord> {
    if (!(await this.promotions.findById(id))) throw new NotFoundException(PROMOTION_NOT_FOUND);
    if (!file) throw new InvalidImageException();
    const uploaded = await this.imageStorage.upload(file, { folder: 'vitto-club/promotions', access: 'PUBLIC' });
    if (uploaded.url === null) throw new Error('A public image must come back with its url');
    const photo = { publicId: uploaded.publicId, url: uploaded.url };

    let result: { promotion: PromotionRecord; previousPublicId: string | null };
    try {
      result = await this.transactionRunner.run(async () => {
        const current = await this.lockOrFail(id);
        const promotion = await this.promotions.updatePhoto(id, kind, photo);
        return { promotion, previousPublicId: photoOf(current, kind).publicId };
      });
    } catch (error) {
      await this.discardImage(photo.publicId);
      throw error;
    }
    if (result.previousPublicId !== null) await this.discardImage(result.previousPublicId);
    return result.promotion;
  }

  // Quita una de las dos fotos: el Cliente vuelve a ver la ilustración genérica. 404 si no la tiene
  async removePhoto(id: number, kind: PromotionPhotoKind): Promise<PromotionRecord> {
    const result = await this.transactionRunner.run(async () => {
      const current = await this.lockOrFail(id);
      const { publicId } = photoOf(current, kind);
      if (publicId === null) throw new NotFoundException(PROMOTION_WITHOUT_PHOTO);
      return { promotion: await this.promotions.updatePhoto(id, kind, null), publicId };
    });
    await this.discardImage(result.publicId);
    return result.promotion;
  }

  private async lockOrFail(id: number): Promise<PromotionRecord> {
    const promotion = await this.promotions.lockById(id);
    if (!promotion) throw new NotFoundException(PROMOTION_NOT_FOUND);
    return promotion;
  }

  // Borra una imagen de Cloudinary fuera de la transacción: si falla, solo queda en el log
  private async discardImage(publicId: string): Promise<void> {
    try {
      await this.imageStorage.delete(publicId, 'PUBLIC');
    } catch (error) {
      this.logger.error(
        `No se pudo borrar la imagen ${publicId} de Cloudinary`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
