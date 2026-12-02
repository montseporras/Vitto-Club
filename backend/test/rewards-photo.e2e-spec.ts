import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { deletePointsMovements } from './delete-points-movements.js';
import { AccessTokenIssuer } from '../src/auth/domain/port/access-token-issuer.js';
import type { AuthRole } from '../src/auth/domain/auth-role.js';
import { ImageStorage } from '../src/images/domain/port/image-storage.js';
import { MAX_IMAGE_BYTES } from '../src/images/domain/image-validation.js';
import type { FakeImageStorage } from '../src/images/infrastructure/fake-image-storage.js';

const INVALID_IMAGE_MESSAGE = 'Usá una imagen JPG, PNG o WebP de hasta 2 MB.';

// Una imagen PNG "de mentira": lo que se valida es el contenido (los primeros bytes) y el tamaño
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const pngOfSize = (bytes: number) => Buffer.concat([PNG_SIGNATURE, Buffer.alloc(bytes - PNG_SIGNATURE.length)]);

// Cubre US-34, la foto de la recompensa (contrato S5 §3.5.1 y §3.5.2, CA-34.9 a CA-34.11 y CA-34.14 a
// CA-34.16) contra Postgres real. Usa el adaptador falso de imágenes (IMAGES_STORAGE_ENABLED=false):
// nunca llama a Cloudinary.
describe('Foto de la recompensa (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let storage: FakeImageStorage;
  // La auditoría es solo inserción: no se borra, se mira desde el último id
  let lastAuditId = 0;
  let admin: Staff;
  let cashier: Staff;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

    // Mismo mecanismo que rewards-edit.e2e-spec.ts: el token se arma con los headers de test
    const issuer = moduleFixture.get(AccessTokenIssuer, { strict: false });
    app.use(async (req: Request, _res: Response, next: NextFunction) => {
      const role = req.header('x-test-auth-role') as AuthRole | undefined;
      if (role) {
        const accountId = Number(req.header('x-test-account-id') ?? 1);
        const employeeIdHeader = req.header('x-test-employee-id');
        const customerIdHeader = req.header('x-test-customer-id');
        const token = await issuer.issue({
          accountId,
          role,
          ...(employeeIdHeader ? { employeeId: Number(employeeIdHeader) } : {}),
          ...(customerIdHeader ? { customerId: Number(customerIdHeader) } : {}),
        });
        req.headers.authorization = `Bearer ${token}`;
      }
      next();
    });

    await app.init();
    prisma = app.get(PrismaService);
    // Con IMAGES_STORAGE_ENABLED=false el puerto es el adaptador falso, que recuerda lo que recibió
    storage = moduleFixture.get(ImageStorage, { strict: false }) as FakeImageStorage;
  });

  afterAll(async () => {
    await cleanDatabase();
    await app.close();
  });

  beforeEach(async () => {
    await cleanDatabase();
    storage.uploads.length = 0;
    storage.deletions.length = 0;
    admin = await seedEmployee('admin@vitto.club', 'ADMIN', 'Valeria', 'Vitto');
    cashier = await seedEmployee('cajero@vitto.club', 'CASHIER', 'Bruno', 'Pérez');
    lastAuditId = (await prisma.auditLog.findFirst({ orderBy: { id: 'desc' } }))?.id ?? 0;
  });

  async function cleanDatabase() {
    await deletePointsMovements(prisma);
    await prisma.redemption.deleteMany();
    await prisma.reward.deleteMany();
    await prisma.pointsLot.deleteMany();
    await prisma.customerPoints.deleteMany();
    await prisma.consumption.deleteMany();
    await prisma.session.deleteMany();
    await prisma.account.deleteMany();
    await prisma.employee.deleteMany();
    await prisma.customer.deleteMany();
  }

  const newAuditRows = () =>
    prisma.auditLog.findMany({ where: { id: { gt: lastAuditId } }, orderBy: { id: 'asc' } });

  async function seedEmployee(email: string, role: 'ADMIN' | 'CASHIER', firstName: string, lastName: string) {
    const employee = await prisma.employee.create({
      data: { firstName, lastName, phone: '3510000000', email, role, isActive: true },
    });
    const account = await prisma.account.create({
      data: { email, passwordHash: 'hashed:secreta123', role, isActive: true, employeeId: employee.id },
    });
    return { employee, account };
  }

  type Staff = Awaited<ReturnType<typeof seedEmployee>>;

  const staffHeaders = (role: 'ADMIN' | 'CASHIER', staff: Staff) => ({
    'x-test-auth-role': role,
    'x-test-account-id': String(staff.account.id),
    'x-test-employee-id': String(staff.employee.id),
  });

  const customerHeaders = { 'x-test-auth-role': 'CUSTOMER', 'x-test-account-id': '999', 'x-test-customer-id': '1' };

  async function seedReward(data: Partial<Prisma.RewardUncheckedCreateInput> = {}) {
    return await prisma.reward.create({ data: { name: 'Café + medialuna', points: 150, stock: 20, ...data } });
  }

  const withPhoto = {
    photoPublicId: 'vitto-club/rewards/vieja',
    photoUrl: 'https://images.fake.test/vitto-club/rewards/vieja.jpg',
  };

  const putPhoto = (id: number, file: Buffer, filename = 'foto.png') =>
    request(app.getHttpServer())
      .put(`/api/recompensas/${id}/foto`)
      .set(staffHeaders('ADMIN', admin))
      .attach('photo', file, { filename, contentType: 'image/png' });

  const deletePhoto = (id: number) =>
    request(app.getHttpServer()).delete(`/api/recompensas/${id}/foto`).set(staffHeaders('ADMIN', admin));

  describe('PUT /api/recompensas/:id/foto', () => {
    it('CA-34.9: sube la foto, responde { photoUrl } y la guarda en la carpeta de recompensas', async () => {
      const reward = await seedReward();

      const res = await putPhoto(reward.id, pngOfSize(1024)).expect(200);

      expect(storage.uploads).toHaveLength(1);
      const [uploaded] = storage.uploads;
      expect(uploaded?.publicId).toMatch(/^vitto-club\/rewards\//);
      expect(res.body).toEqual({ photoUrl: uploaded?.url });
      const stored = await prisma.reward.findUniqueOrThrow({ where: { id: reward.id } });
      expect(stored).toMatchObject({ photoPublicId: uploaded?.publicId, photoUrl: uploaded?.url });
      // Era la primera foto: no hay nada que borrar
      expect(storage.deletions).toEqual([]);
    });

    it('CA-34.9: photoUrl viaja en el detalle, el listado y las disponibles', async () => {
      const reward = await seedReward();
      const res = await putPhoto(reward.id, pngOfSize(1024)).expect(200);
      const { photoUrl } = res.body as { photoUrl: string };

      const detail = await request(app.getHttpServer())
        .get(`/api/recompensas/${reward.id}`)
        .set(staffHeaders('ADMIN', admin))
        .expect(200);
      expect(detail.body.photoUrl).toBe(photoUrl);

      const list = await request(app.getHttpServer()).get('/api/recompensas').set(staffHeaders('ADMIN', admin)).expect(200);
      expect(list.body.items[0].photoUrl).toBe(photoUrl);

      const available = await request(app.getHttpServer())
        .get('/api/recompensas/disponibles')
        .set(staffHeaders('CASHIER', cashier))
        .expect(200);
      expect(available.body[0].photoUrl).toBe(photoUrl);
    });

    it('CA-34.9: al reemplazar, guarda la nueva y borra la anterior de Cloudinary', async () => {
      const reward = await seedReward(withPhoto);

      const res = await putPhoto(reward.id, pngOfSize(2048)).expect(200);

      const stored = await prisma.reward.findUniqueOrThrow({ where: { id: reward.id } });
      expect(stored.photoUrl).toBe(res.body.photoUrl);
      expect(stored.photoPublicId).not.toBe(withPhoto.photoPublicId);
      expect(storage.deletions).toEqual([{ publicId: withPhoto.photoPublicId, access: 'PUBLIC' }]);
    });

    it('CA-34.14: audita REWARD_UPDATED con "Foto: Actualizada" a nombre del Administrador', async () => {
      const reward = await seedReward();

      await putPhoto(reward.id, pngOfSize(1024)).expect(200);

      const rows = await newAuditRows();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        actorType: 'EMPLOYEE',
        actorAccountId: admin.account.id,
        performedBy: 'Valeria Vitto',
        module: 'REWARDS',
        actionCode: 'REWARD_UPDATED',
        description: 'Editó la recompensa "Café + medialuna"',
        details: [{ label: 'Foto', value: 'Actualizada' }],
      });
    });

    it('CA-34.11: una imagen de 2 MB exactos se acepta', async () => {
      const reward = await seedReward();

      await putPhoto(reward.id, pngOfSize(MAX_IMAGE_BYTES)).expect(200);
    });

    it('CA-34.11: un archivo que no es JPG, PNG ni WebP (aunque se llame .jpg) → 400 INVALID_IMAGE, sin guardar ni auditar', async () => {
      const reward = await seedReward();

      const res = await putPhoto(reward.id, Buffer.from('%PDF-1.4 esto no es una imagen'), 'foto.jpg').expect(400);

      expect(res.body).toMatchObject({ statusCode: 400, code: 'INVALID_IMAGE', message: INVALID_IMAGE_MESSAGE });
      expect(storage.uploads).toEqual([]);
      const stored = await prisma.reward.findUniqueOrThrow({ where: { id: reward.id } });
      expect(stored).toMatchObject({ photoPublicId: null, photoUrl: null });
      expect(await newAuditRows()).toEqual([]);
    });

    it('CA-34.11: de más de 2 MB → 400 INVALID_IMAGE', async () => {
      const reward = await seedReward();

      for (const bytes of [MAX_IMAGE_BYTES + 1, MAX_IMAGE_BYTES + 100]) {
        const res = await putPhoto(reward.id, pngOfSize(bytes)).expect(400);
        expect(res.body).toMatchObject({ code: 'INVALID_IMAGE', message: INVALID_IMAGE_MESSAGE });
      }
      expect(storage.uploads).toEqual([]);
    });

    it('CA-34.11: sin archivo → 400 INVALID_IMAGE', async () => {
      const reward = await seedReward();

      const res = await request(app.getHttpServer())
        .put(`/api/recompensas/${reward.id}/foto`)
        .set(staffHeaders('ADMIN', admin))
        .expect(400);

      expect(res.body).toMatchObject({ code: 'INVALID_IMAGE', message: INVALID_IMAGE_MESSAGE });
    });

    it('CA-34.11: si la imagen es inválida, la foto anterior queda como estaba', async () => {
      const reward = await seedReward(withPhoto);

      await putPhoto(reward.id, Buffer.from('no es una imagen')).expect(400);

      const stored = await prisma.reward.findUniqueOrThrow({ where: { id: reward.id } });
      expect(stored).toMatchObject(withPhoto);
      expect(storage.deletions).toEqual([]);
    });

    it('CA-34.15: inexistente → 404 "No existe la recompensa."', async () => {
      const res = await putPhoto(999999, pngOfSize(1024)).expect(404);

      expect(res.body.message).toBe('No existe la recompensa.');
      expect(storage.uploads).toEqual([]);
    });

    it('CA-34.15: dada de baja → 404, no sube nada y no toca su foto', async () => {
      const reward = await seedReward({ ...withPhoto, status: 'DELETED', deletedAt: new Date() });

      const res = await putPhoto(reward.id, pngOfSize(1024)).expect(404);

      expect(res.body.message).toBe('No existe la recompensa.');
      expect(storage.uploads).toEqual([]);
      expect(storage.deletions).toEqual([]);
      const stored = await prisma.reward.findUniqueOrThrow({ where: { id: reward.id } });
      expect(stored).toMatchObject(withPhoto);
    });
  });

  describe('DELETE /api/recompensas/:id/foto', () => {
    it('CA-34.10: quita la foto → 204, la imagen genérica vuelve (photoUrl null) y se borra de Cloudinary', async () => {
      const reward = await seedReward(withPhoto);

      const res = await deletePhoto(reward.id).expect(204);

      expect(res.body).toEqual({});
      const stored = await prisma.reward.findUniqueOrThrow({ where: { id: reward.id } });
      expect(stored).toMatchObject({ photoPublicId: null, photoUrl: null });
      expect(storage.deletions).toEqual([{ publicId: withPhoto.photoPublicId, access: 'PUBLIC' }]);
      const detail = await request(app.getHttpServer())
        .get(`/api/recompensas/${reward.id}`)
        .set(staffHeaders('ADMIN', admin))
        .expect(200);
      expect(detail.body.photoUrl).toBeNull();
    });

    it('CA-34.14: audita REWARD_UPDATED con "Foto: Quitada"', async () => {
      const reward = await seedReward(withPhoto);

      await deletePhoto(reward.id).expect(204);

      const rows = await newAuditRows();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        actorType: 'EMPLOYEE',
        actorAccountId: admin.account.id,
        module: 'REWARDS',
        actionCode: 'REWARD_UPDATED',
        description: 'Editó la recompensa "Café + medialuna"',
        details: [{ label: 'Foto', value: 'Quitada' }],
      });
    });

    it('CA-34.10: sin foto → 404 "La recompensa no tiene foto.", sin auditar', async () => {
      const reward = await seedReward();

      const res = await deletePhoto(reward.id).expect(404);

      expect(res.body.message).toBe('La recompensa no tiene foto.');
      expect(await newAuditRows()).toEqual([]);
    });

    it('CA-34.15: inexistente → 404 "No existe la recompensa."', async () => {
      const res = await deletePhoto(999999).expect(404);

      expect(res.body.message).toBe('No existe la recompensa.');
    });

    it('CA-34.15: dada de baja → 404 y su foto NO se borra (la siguen mostrando los canjes viejos)', async () => {
      const reward = await seedReward({ ...withPhoto, status: 'DELETED', deletedAt: new Date() });

      const res = await deletePhoto(reward.id).expect(404);

      expect(res.body.message).toBe('No existe la recompensa.');
      expect(storage.deletions).toEqual([]);
      const stored = await prisma.reward.findUniqueOrThrow({ where: { id: reward.id } });
      expect(stored).toMatchObject(withPhoto);
    });
  });

  describe('permisos', () => {
    it('CA-34.16: PUT y DELETE → Cajero 403, Cliente 403, sin token 401', async () => {
      const reward = await seedReward(withPhoto);
      const url = `/api/recompensas/${reward.id}/foto`;
      const calls = {
        PUT: () => request(app.getHttpServer()).put(url).attach('photo', pngOfSize(1024), { filename: 'foto.png' }),
        DELETE: () => request(app.getHttpServer()).delete(url),
      };

      for (const call of Object.values(calls)) {
        await call().set(staffHeaders('CASHIER', cashier)).expect(403);
        await call().set(customerHeaders).expect(403);
        await call().expect(401);
      }

      const stored = await prisma.reward.findUniqueOrThrow({ where: { id: reward.id } });
      expect(stored).toMatchObject(withPhoto);
      expect(storage.uploads).toEqual([]);
      expect(storage.deletions).toEqual([]);
      expect(await newAuditRows()).toEqual([]);
    });
  });
});
