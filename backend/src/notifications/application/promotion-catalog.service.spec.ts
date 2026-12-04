// PROMO-CATALOGO: pruebas del servicio de las promociones del local con dobles en memoria (sin base ni Cloudinary).
import { ConflictException, NotFoundException } from '@nestjs/common';
import { InvalidImageException } from '../../images/application/invalid-image.exception.js';
import {
  ImageStorage,
  type ImageAccess,
  type StoredImage,
  type UploadImageOptions,
} from '../../images/domain/port/image-storage.js';
import { PromotionRepository } from '../domain/port/promotion.repository.js';
import { TransactionRunner } from '../domain/port/transaction-runner.js';
import type {
  PromotionFields,
  PromotionPhotoKind,
  PromotionRecord,
  PromotionStatus,
} from '../domain/promotion-catalog.js';
import { PromotionCatalogService } from './promotion-catalog.service.js';

class FakePromotions extends PromotionRepository {
  readonly rows: (PromotionRecord & { deleted: boolean })[] = [];
  private nextId = 1;

  private alive(id: number) {
    return this.rows.find((row) => row.id === id && !row.deleted) ?? null;
  }

  async findAll(status?: PromotionStatus) {
    return this.rows.filter((row) => !row.deleted && (!status || row.status === status)).reverse();
  }

  async findById(id: number) {
    return this.alive(id);
  }

  async lockById(id: number) {
    const row = this.alive(id);
    return row ? { ...row } : null;
  }

  async create(fields: PromotionFields) {
    const at = new Date(Date.UTC(2026, 11, this.nextId));
    const row = {
      id: this.nextId++,
      ...fields,
      status: 'ACTIVE' as const,
      horizontalPhotoPublicId: null,
      horizontalPhotoUrl: null,
      verticalPhotoPublicId: null,
      verticalPhotoUrl: null,
      createdAt: at,
      updatedAt: at,
      deleted: false,
    };
    this.rows.push(row);
    return row;
  }

  async update(id: number, fields: PromotionFields) {
    return Object.assign(this.alive(id)!, fields);
  }

  async updateStatus(id: number, status: PromotionStatus) {
    return Object.assign(this.alive(id)!, { status });
  }

  async updatePhoto(id: number, kind: PromotionPhotoKind, photo: { publicId: string; url: string } | null) {
    const row = this.alive(id)!;
    if (kind === 'HORIZONTAL') {
      row.horizontalPhotoPublicId = photo?.publicId ?? null;
      row.horizontalPhotoUrl = photo?.url ?? null;
    } else {
      row.verticalPhotoPublicId = photo?.publicId ?? null;
      row.verticalPhotoUrl = photo?.url ?? null;
    }
    return row;
  }

  async markDeleted(id: number) {
    this.alive(id)!.deleted = true;
  }
}

class FakeImages extends ImageStorage {
  readonly uploaded: UploadImageOptions[] = [];
  readonly deleted: string[] = [];
  private next = 1;

  async upload(_file: Buffer, options: UploadImageOptions): Promise<StoredImage> {
    this.uploaded.push(options);
    const publicId = `${options.folder}/img-${this.next++}`;
    return { publicId, url: `https://img/${publicId}.jpg` };
  }

  async delete(publicId: string, _access: ImageAccess) {
    this.deleted.push(publicId);
  }

  signedUrl(publicId: string) {
    return publicId;
  }
}

class DirectRunner extends TransactionRunner {
  async run<T>(fn: () => Promise<T>): Promise<T> {
    return await fn();
  }
}

function setup() {
  const promotions = new FakePromotions();
  const images = new FakeImages();
  return { promotions, images, service: new PromotionCatalogService(promotions, images, new DirectRunner()) };
}

const file = Buffer.from('imagen');

describe('PromotionCatalogService', () => {
  it('crea la promoción activa y con los textos recortados', async () => {
    const { service } = setup();

    const created = await service.create({ title: ' Pizza libre ', description: ' Viernes ', schedule: '  ' });

    expect(created).toMatchObject({ title: 'Pizza libre', description: 'Viernes', schedule: null, status: 'ACTIVE' });
  });

  it('el Cliente ve solo las activas; el Administrador, todas menos las eliminadas, la más nueva primero', async () => {
    const { service } = setup();
    const a = await service.create({ title: 'A', description: 'a' });
    const b = await service.create({ title: 'B', description: 'b' });
    const c = await service.create({ title: 'C', description: 'c' });
    await service.changeStatus(b.id, 'INACTIVE');
    await service.delete(c.id);

    expect((await service.list()).map((p) => p.title)).toEqual(['B', 'A']);
    expect((await service.listActive()).map((p) => p.id)).toEqual([a.id]);
  });

  it('activar una activa o inactivar una inactiva: 409 PROMOTION_INVALID_STATUS', async () => {
    const { service } = setup();
    const promo = await service.create({ title: 'A', description: 'a' });

    const error = await service.changeStatus(promo.id, 'ACTIVE').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getResponse()).toMatchObject({ code: 'PROMOTION_INVALID_STATUS' });
  });

  it('editar, cambiar el estado o eliminar una que no existe: 404', async () => {
    const { service } = setup();

    await expect(service.update(9, { title: 'A', description: 'a' })).rejects.toThrow(NotFoundException);
    await expect(service.changeStatus(9, 'INACTIVE')).rejects.toThrow(NotFoundException);
    await expect(service.delete(9)).rejects.toThrow(NotFoundException);
  });

  it('sube cada foto en su columna, en la carpeta de promociones, y al reemplazarla borra la anterior', async () => {
    const { service, images } = setup();
    const promo = await service.create({ title: 'A', description: 'a' });

    await service.uploadPhoto(promo.id, 'HORIZONTAL', file);
    const updated = await service.uploadPhoto(promo.id, 'HORIZONTAL', file);
    const withVertical = await service.uploadPhoto(promo.id, 'VERTICAL', file);

    expect(updated.horizontalPhotoUrl).toBe('https://img/vitto-club/promotions/img-2.jpg');
    expect(withVertical.verticalPhotoUrl).toBe('https://img/vitto-club/promotions/img-3.jpg');
    expect(images.uploaded.every((options) => options.folder === 'vitto-club/promotions' && options.access === 'PUBLIC')).toBe(true);
    expect(images.deleted).toEqual(['vitto-club/promotions/img-1']);
  });

  it('sin archivo: 400 INVALID_IMAGE; promoción inexistente: 404 sin subir nada', async () => {
    const { service, images } = setup();
    const promo = await service.create({ title: 'A', description: 'a' });

    await expect(service.uploadPhoto(promo.id, 'VERTICAL', undefined)).rejects.toThrow(InvalidImageException);
    await expect(service.uploadPhoto(9, 'VERTICAL', file)).rejects.toThrow(NotFoundException);
    expect(images.uploaded).toEqual([]);
  });

  it('quitar una foto la borra; quitar una que no tiene: 404', async () => {
    const { service, images } = setup();
    const promo = await service.create({ title: 'A', description: 'a' });
    await service.uploadPhoto(promo.id, 'VERTICAL', file);

    const updated = await service.removePhoto(promo.id, 'VERTICAL');

    expect(updated.verticalPhotoUrl).toBeNull();
    expect(images.deleted).toEqual(['vitto-club/promotions/img-1']);
    await expect(service.removePhoto(promo.id, 'HORIZONTAL')).rejects.toThrow(NotFoundException);
  });

  it('al eliminar borra las dos fotos de Cloudinary', async () => {
    const { service, images } = setup();
    const promo = await service.create({ title: 'A', description: 'a' });
    await service.uploadPhoto(promo.id, 'HORIZONTAL', file);
    await service.uploadPhoto(promo.id, 'VERTICAL', file);

    await service.delete(promo.id);

    expect(images.deleted.sort()).toEqual(['vitto-club/promotions/img-1', 'vitto-club/promotions/img-2']);
  });
});
