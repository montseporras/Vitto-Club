import type { ImageStorage } from '../../images/domain/port/image-storage.js';
import type { CustomerPhotoRepository } from '../domain/port/customer-photo.repository.js';
import type { TransactionRunner } from '../domain/port/transaction-runner.js';
import { CustomerPhotoService } from './customer-photo.service.js';
import type { CustomersService } from './customers.service.js';

describe('CustomerPhotoService (FOTO-PERFIL)', () => {
  let photos: { findPublicId: jest.Mock; replacePublicId: jest.Mock };
  let storage: { upload: jest.Mock; delete: jest.Mock; signedUrl: jest.Mock };
  let active: boolean;
  let service: CustomerPhotoService;
  const file = Buffer.from([0xff, 0xd8, 0xff]);

  beforeEach(() => {
    active = true;
    photos = { findPublicId: jest.fn().mockResolvedValue(null), replacePublicId: jest.fn().mockResolvedValue(null) };
    storage = {
      upload: jest.fn().mockResolvedValue({ publicId: 'nueva', url: null }),
      delete: jest.fn().mockResolvedValue(undefined),
      signedUrl: jest.fn((id: string) => `firmada/${id}`),
    };
    service = new CustomerPhotoService(
      { findById: jest.fn(async () => ({ isActive: () => active })) } as unknown as CustomersService,
      photos as unknown as CustomerPhotoRepository,
      storage as unknown as ImageStorage,
      { run: <T>(fn: () => Promise<T>) => fn() } as TransactionRunner,
    );
  });

  it('CA-FP.2: sin foto es null; con foto, una URL firmada', async () => {
    await expect(service.signedUrlOf(1)).resolves.toBeNull();
    photos.findPublicId.mockResolvedValue('actual');
    await expect(service.signedUrlOf(1)).resolves.toBe('firmada/actual');
  });

  it('CA-FP.1: sube con entrega autenticada y borra la anterior', async () => {
    photos.replacePublicId.mockResolvedValue('vieja');

    await expect(service.upload(1, file)).resolves.toBe('firmada/nueva');

    expect(storage.upload).toHaveBeenCalledWith(file, { folder: 'vitto-club/customers', access: 'AUTHENTICATED' });
    expect(storage.delete).toHaveBeenCalledWith('vieja', 'AUTHENTICATED');
  });

  it('si no se puede guardar, borra la imagen recién subida', async () => {
    photos.replacePublicId.mockRejectedValue(new Error('sin base'));

    await expect(service.upload(1, file)).rejects.toThrow('sin base');

    expect(storage.delete).toHaveBeenCalledWith('nueva', 'AUTHENTICATED');
  });

  it('CA-FP.3: quitar sin foto → "No tenés foto de perfil."', async () => {
    await expect(service.remove(1)).rejects.toThrow('No tenés foto de perfil.');
    expect(storage.delete).not.toHaveBeenCalled();
  });

  it('un cliente dado de baja no puede subir', async () => {
    active = false;

    await expect(service.upload(1, file)).rejects.toThrow('Authentication required');
    expect(storage.upload).not.toHaveBeenCalled();
  });
});
