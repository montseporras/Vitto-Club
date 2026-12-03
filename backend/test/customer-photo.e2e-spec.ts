import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AccessTokenIssuer } from '../src/auth/domain/port/access-token-issuer.js';
import type { AuthRole } from '../src/auth/domain/auth-role.js';
import { deleteNotifications } from './delete-notifications.js';
import { deletePointsMovements } from './delete-points-movements.js';

const SIGNED = /^https:\/\/images\.fake\.test\/signed\/vitto-club\/customers\/fake-\d+\.jpg\?expires=\d+$/;
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

// Cubre FOTO-PERFIL (contrato S5 §3.5.3) contra Postgres real, con el adaptador falso de imágenes.
describe('Foto de perfil del Cliente (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

    const issuer = moduleFixture.get(AccessTokenIssuer, { strict: false });
    app.use(async (req: Request, _res: Response, next: NextFunction) => {
      const role = req.header('x-test-auth-role') as AuthRole | undefined;
      if (role) {
        const customerId = req.header('x-test-customer-id');
        const token = await issuer.issue({
          accountId: 1,
          role,
          ...(customerId ? { customerId: Number(customerId) } : { employeeId: 1 }),
        });
        req.headers.authorization = `Bearer ${token}`;
      }
      next();
    });

    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await cleanDatabase();
    await app.close();
  });

  beforeEach(cleanDatabase);

  async function cleanDatabase() {
    await deleteNotifications(prisma);
    await deletePointsMovements(prisma);
    await prisma.redemption.deleteMany();
    await prisma.reward.deleteMany();
    await prisma.customerMission.deleteMany();
    await prisma.mission.deleteMany();
    await prisma.pointsLot.deleteMany();
    await prisma.customerPoints.deleteMany();
    await prisma.consumption.deleteMany();
    await prisma.session.deleteMany();
    await prisma.account.deleteMany();
    await prisma.employee.deleteMany();
    await prisma.customerStatusChange.deleteMany();
    await prisma.customer.deleteMany();
  }

  let documentSeq = 70000000;
  async function seedCustomer(active = true) {
    documentSeq += 1;
    return prisma.customer.create({
      data: {
        firstName: 'Lucía',
        lastName: 'Fernández',
        documentType: 'DNI',
        documentNumber: String(documentSeq),
        email: `${documentSeq}@mail.com`,
        isActive: active,
      },
    });
  }

  const asCustomer = (id: number) => ({ 'x-test-auth-role': 'CUSTOMER', 'x-test-customer-id': String(id) });
  const asRole = (role: AuthRole) => ({ 'x-test-auth-role': role });
  const upload = (id: number, file: Buffer = JPEG) =>
    request(app.getHttpServer())
      .put('/api/customers/me/foto')
      .set(asCustomer(id))
      .attach('photo', file, 'foto.jpg');
  const get = (url: string, headers: Record<string, string>) => request(app.getHttpServer()).get(url).set(headers);

  it('CA-FP.1 y CA-FP.2: subir y verla en las tres consultas', async () => {
    const customer = await seedCustomer();
    const before = await get('/api/customers/me', asCustomer(customer.id)).expect(200);
    expect(before.body.photoUrl).toBeNull();

    const res = await upload(customer.id).expect(200);
    expect(res.body).toEqual({ photoUrl: expect.stringMatching(SIGNED) });

    const mine = await get('/api/customers/me', asCustomer(customer.id)).expect(200);
    const byId = await get(`/api/customers/${customer.id}`, asRole('ADMIN')).expect(200);
    const byDocument = await get(
      `/api/customers/by-document?documentType=DNI&documentNumber=${customer.documentNumber}`,
      asRole('CASHIER'),
    ).expect(200);
    for (const body of [mine.body, byId.body, byDocument.body]) {
      expect(body.photoUrl).toMatch(SIGNED);
    }
    const row = await prisma.customer.findUniqueOrThrow({ where: { id: customer.id } });
    expect(row.photoUrl).toBeNull();
  });

  it('reemplazar cambia la imagen guardada', async () => {
    const customer = await seedCustomer();
    await upload(customer.id).expect(200);
    const first = (await prisma.customer.findUniqueOrThrow({ where: { id: customer.id } })).photoPublicId;

    await upload(customer.id).expect(200);

    const second = (await prisma.customer.findUniqueOrThrow({ where: { id: customer.id } })).photoPublicId;
    expect(second).not.toBe(first);
  });

  it('CA-FP.3: quitar → 204; sin foto → 404', async () => {
    const customer = await seedCustomer();
    await upload(customer.id).expect(200);

    await request(app.getHttpServer()).delete('/api/customers/me/foto').set(asCustomer(customer.id)).expect(204);
    const again = await request(app.getHttpServer())
      .delete('/api/customers/me/foto')
      .set(asCustomer(customer.id))
      .expect(404);

    expect(again.body.message).toBe('No tenés foto de perfil.');
  });

  it.each([
    ['un PDF renombrado', Buffer.from('%PDF-1.7')],
    ['más de 2 MB', Buffer.concat([JPEG, Buffer.alloc(2 * 1024 * 1024)])],
  ])('CA-FP.4: %s → 400 INVALID_IMAGE', async (_name, file) => {
    const customer = await seedCustomer();

    const res = await upload(customer.id, file).expect(400);

    expect(res.body.code).toBe('INVALID_IMAGE');
  });

  it('sin archivo → 400 INVALID_IMAGE', async () => {
    const customer = await seedCustomer();

    const res = await request(app.getHttpServer()).put('/api/customers/me/foto').set(asCustomer(customer.id)).expect(400);

    expect(res.body.code).toBe('INVALID_IMAGE');
  });

  it('CA-FP.6: subir y quitar no se auditan', async () => {
    const customer = await seedCustomer();
    const before = await prisma.auditLog.count();

    await upload(customer.id).expect(200);
    await request(app.getHttpServer()).delete('/api/customers/me/foto').set(asCustomer(customer.id)).expect(204);

    expect(await prisma.auditLog.count()).toBe(before);
  });

  it('CA-FP.7: Administrador y Cajero → 403; cliente dado de baja → 401', async () => {
    for (const role of ['ADMIN', 'CASHIER'] as const) {
      await request(app.getHttpServer()).delete('/api/customers/me/foto').set(asRole(role)).expect(403);
    }
    const inactive = await seedCustomer(false);
    await upload(inactive.id).expect(401);
  });
});
