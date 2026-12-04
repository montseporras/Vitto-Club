// PROMO-CATALOGO: promociones del local contra Postgres real. Las fotos usan el adaptador falso (IMAGES_STORAGE_ENABLED
// =false en setup-e2e-env.ts): valida el archivo por contenido pero no sube nada.
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { AccessTokenIssuer } from '../src/auth/domain/port/access-token-issuer.js';
import type { AuthRole } from '../src/auth/domain/auth-role.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Un PNG mínimo de verdad (firma + IHDR) y un "PDF" renombrado
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4f30000000049454e44ae426082',
  'hex',
);
const NOT_AN_IMAGE = Buffer.from('%PDF-1.4 no soy una imagen');

describe('Catálogo de promociones (e2e, PROMO-CATALOGO)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let lastAuditId = 0;

  const admin = { 'x-test-auth-role': 'ADMIN', 'x-test-account-id': '1', 'x-test-employee-id': '1' };
  const cashier = { 'x-test-auth-role': 'CASHIER', 'x-test-account-id': '2', 'x-test-employee-id': '2' };
  const customer = { 'x-test-auth-role': 'CUSTOMER', 'x-test-account-id': '3', 'x-test-customer-id': '3' };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    const issuer = moduleFixture.get(AccessTokenIssuer, { strict: false });
    app.use(async (req: Request, _res: Response, next: NextFunction) => {
      const role = req.header('x-test-auth-role') as AuthRole | undefined;
      if (role) {
        const employeeId = req.header('x-test-employee-id');
        const customerId = req.header('x-test-customer-id');
        const token = await issuer.issue({
          accountId: Number(req.header('x-test-account-id') ?? 1),
          role,
          ...(employeeId ? { employeeId: Number(employeeId) } : {}),
          ...(customerId ? { customerId: Number(customerId) } : {}),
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

  async function cleanDatabase() {
    await prisma.promotionSend.updateMany({ data: { promotionId: null } });
    await prisma.promotion.deleteMany();
  }

  beforeEach(async () => {
    await cleanDatabase();
    lastAuditId = (await prisma.auditLog.findFirst({ orderBy: { id: 'desc' } }))?.id ?? 0;
  });

  const server = () => request(app.getHttpServer());
  const create = (body: object = { title: 'Pizza libre', description: 'Todos los viernes.' }) =>
    server().post('/api/promociones').set(admin).send(body);
  const upload = (id: number, kind: 'horizontal' | 'vertical', file = PNG, headers = admin) =>
    server().put(`/api/promociones/${id}/foto-${kind}`).set(headers).attach('photo', file, 'foto.png');

  describe('POST y GET /api/promociones', () => {
    it('crea la promoción activa, sin fotos, con la forma completa de la respuesta', async () => {
      const response = await create({ title: '  Pizza libre ', description: 'Todos los viernes.', schedule: 'Viernes 20 a 23' });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(Number),
        title: 'Pizza libre',
        description: 'Todos los viernes.',
        schedule: 'Viernes 20 a 23',
        status: 'ACTIVE',
        horizontalPhotoUrl: null,
        verticalPhotoUrl: null,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('días y horarios vacío queda en null', async () => {
      expect((await create({ title: 'A', description: 'a', schedule: '   ' })).body.schedule).toBeNull();
    });

    it.each([
      ['sin título', { description: 'a' }, 'El título es obligatorio.'],
      ['título solo con espacios', { title: '   ', description: 'a' }, 'El título es obligatorio.'],
      ['título de 61 caracteres', { title: 'a'.repeat(61), description: 'a' }, 'El título no puede superar los 60 caracteres.'],
      ['sin descripción', { title: 'A' }, 'La descripción es obligatoria.'],
      ['descripción de 301', { title: 'A', description: 'a'.repeat(301) }, 'La descripción no puede superar los 300 caracteres.'],
      ['horario de 81', { title: 'A', description: 'a', schedule: 'a'.repeat(81) }, 'Los días y horarios no pueden superar los 80 caracteres.'],
    ])('%s: 400', async (_name, body, message) => {
      const response = await create(body);

      expect(response.status).toBe(400);
      expect([response.body.message].flat()).toContain(message);
      expect(await prisma.promotion.count()).toBe(0);
    });

    it('lista todas menos las eliminadas, la más nueva primero', async () => {
      const first = (await create({ title: 'Primera', description: 'a' })).body;
      await create({ title: 'Segunda', description: 'b' });
      const third = (await create({ title: 'Tercera', description: 'c' })).body;
      await server().patch(`/api/promociones/${first.id}/inactivar`).set(admin);
      await server().delete(`/api/promociones/${third.id}`).set(admin);

      const response = await server().get('/api/promociones').set(admin);

      expect(response.status).toBe(200);
      expect(response.body.map((p: { title: string; status: string }) => [p.title, p.status])).toEqual([
        ['Segunda', 'ACTIVE'],
        ['Primera', 'INACTIVE'],
      ]);
    });
  });

  describe('PUT, activar, inactivar y DELETE', () => {
    it('edita título, descripción y días y horarios', async () => {
      const promo = (await create()).body;

      const response = await server()
        .put(`/api/promociones/${promo.id}`)
        .set(admin)
        .send({ title: 'Pizza libre XL', description: 'Viernes y sábados.', schedule: null });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ title: 'Pizza libre XL', description: 'Viernes y sábados.', schedule: null });
    });

    it('inactivar y activar; repetir el mismo estado: 409 PROMOTION_INVALID_STATUS', async () => {
      const promo = (await create()).body;

      expect((await server().patch(`/api/promociones/${promo.id}/inactivar`).set(admin)).body.status).toBe('INACTIVE');
      const again = await server().patch(`/api/promociones/${promo.id}/inactivar`).set(admin);
      expect(again.status).toBe(409);
      expect(again.body.code).toBe('PROMOTION_INVALID_STATUS');
      expect((await server().patch(`/api/promociones/${promo.id}/activar`).set(admin)).body.status).toBe('ACTIVE');
    });

    it('eliminar: 204 y desaparece; volver a eliminar o editar: 404', async () => {
      const promo = (await create()).body;

      expect((await server().delete(`/api/promociones/${promo.id}`).set(admin)).status).toBe(204);
      expect((await server().delete(`/api/promociones/${promo.id}`).set(admin)).status).toBe(404);
      const edit = await server().put(`/api/promociones/${promo.id}`).set(admin).send({ title: 'A', description: 'a' });
      expect(edit.status).toBe(404);
      expect(edit.body.message).toBe('No existe la promoción.');
    });

    it('no se audita nada', async () => {
      const promo = (await create()).body;
      await server().put(`/api/promociones/${promo.id}`).set(admin).send({ title: 'B', description: 'b' });
      await server().patch(`/api/promociones/${promo.id}/inactivar`).set(admin);
      await server().delete(`/api/promociones/${promo.id}`).set(admin);

      expect(await prisma.auditLog.count({ where: { id: { gt: lastAuditId } } })).toBe(0);
    });
  });

  describe('fotos', () => {
    it('sube la horizontal y la vertical, cada una en su campo', async () => {
      const promo = (await create()).body;

      const horizontal = await upload(promo.id, 'horizontal');
      const vertical = await upload(promo.id, 'vertical');

      expect(horizontal.status).toBe(200);
      expect(horizontal.body.horizontalPhotoUrl).toMatch(/^https:\/\//);
      expect(horizontal.body.verticalPhotoUrl).toBeNull();
      expect(vertical.body.verticalPhotoUrl).toMatch(/^https:\/\//);
      expect(vertical.body.horizontalPhotoUrl).toBe(horizontal.body.horizontalPhotoUrl);
    });

    it('un archivo que no es imagen, o de más de 2 MB: 400 INVALID_IMAGE', async () => {
      const promo = (await create()).body;
      const big = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]);

      for (const file of [NOT_AN_IMAGE, big]) {
        const response = await upload(promo.id, 'horizontal', file);
        expect(response.status).toBe(400);
        expect(response.body.code).toBe('INVALID_IMAGE');
      }
    });

    it('quitar una foto: 200 con la URL en null; quitar una que no tiene: 404', async () => {
      const promo = (await create()).body;
      await upload(promo.id, 'vertical');

      const removed = await server().delete(`/api/promociones/${promo.id}/foto-vertical`).set(admin);
      const again = await server().delete(`/api/promociones/${promo.id}/foto-vertical`).set(admin);

      expect(removed.status).toBe(200);
      expect(removed.body.verticalPhotoUrl).toBeNull();
      expect(again.status).toBe(404);
    });

    it('foto de una promoción que no existe: 404', async () => {
      expect((await upload(999999, 'horizontal')).status).toBe(404);
    });
  });

  describe('GET /api/customers/me/promociones', () => {
    it('el Cliente ve solo las activas, sin estado ni fechas', async () => {
      const visible = (await create({ title: 'Visible', description: 'a', schedule: 'Domingos' })).body;
      const hidden = (await create({ title: 'Oculta', description: 'b' })).body;
      await server().patch(`/api/promociones/${hidden.id}/inactivar`).set(admin);

      const response = await server().get('/api/customers/me/promociones').set(customer);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([
        {
          id: visible.id,
          title: 'Visible',
          description: 'a',
          schedule: 'Domingos',
          horizontalPhotoUrl: null,
          verticalPhotoUrl: null,
        },
      ]);
    });

    it('el Administrador y el Cajero reciben 403; sin token, 401', async () => {
      expect((await server().get('/api/customers/me/promociones').set(admin)).status).toBe(403);
      expect((await server().get('/api/customers/me/promociones').set(cashier)).status).toBe(403);
      expect((await server().get('/api/customers/me/promociones')).status).toBe(401);
    });
  });

  describe('permisos del ABM', () => {
    it.each([
      ['Cajero', cashier],
      ['Cliente', customer],
    ])('%s recibe 403 FORBIDDEN y no se crea nada', async (_role, headers) => {
      const responses = [
        await server().get('/api/promociones').set(headers),
        await server().post('/api/promociones').set(headers).send({ title: 'A', description: 'a' }),
        await server().put('/api/promociones/1').set(headers).send({ title: 'A', description: 'a' }),
        await server().patch('/api/promociones/1/activar').set(headers),
        await server().patch('/api/promociones/1/inactivar').set(headers),
        await server().delete('/api/promociones/1').set(headers),
        await upload(1, 'horizontal', PNG, headers),
        await server().delete('/api/promociones/1/foto-vertical').set(headers),
      ];

      for (const response of responses) {
        expect(response.status).toBe(403);
        expect(response.body.code).toBe('FORBIDDEN');
      }
      expect(await prisma.promotion.count()).toBe(0);
    });

    it('sin token: 401', async () => {
      expect((await server().get('/api/promociones')).status).toBe(401);
      expect((await server().post('/api/promociones').send({ title: 'A', description: 'a' })).status).toBe(401);
    });
  });
});
