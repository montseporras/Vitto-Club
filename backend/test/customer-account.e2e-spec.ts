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

// Cubre CTA-CLI (contrato S5 §3.11) contra Postgres real.
describe('Cuenta de acceso de un cliente (e2e)', () => {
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
        const token = await issuer.issue({
          accountId: 1,
          role,
          ...(role === 'CUSTOMER' ? { customerId: 1 } : { employeeId: 1 }),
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

  let documentSeq = 60000000;
  async function seedCustomer(account?: { active?: boolean; mustChangePassword?: boolean }) {
    documentSeq += 1;
    const customer = await prisma.customer.create({
      data: {
        firstName: 'Lucía',
        lastName: 'Fernández',
        documentType: 'DNI',
        documentNumber: String(documentSeq),
        email: `${documentSeq}@mail.com`,
        isActive: account?.active ?? true,
      },
    });
    const created = account
      ? await prisma.account.create({
          data: {
            email: customer.email,
            passwordHash: 'hashed:secreta123',
            role: 'CUSTOMER',
            isActive: account.active ?? true,
            mustChangePassword: account.mustChangePassword ?? false,
            customerId: customer.id,
          },
        })
      : null;
    return { customer, account: created };
  }

  const get = (id: number | string, role?: AuthRole) => {
    const req = request(app.getHttpServer()).get(`/api/customers/${id}/cuenta`);
    return role ? req.set('x-test-auth-role', role) : req;
  };

  it('CA-CC.1: el Administrador ve la cuenta, sin la contraseña', async () => {
    const { customer, account } = await seedCustomer({ mustChangePassword: true });

    const res = await get(customer.id, 'ADMIN').expect(200);

    expect(res.body).toEqual({
      accountId: account?.id,
      email: customer.email,
      role: 'CUSTOMER',
      active: true,
      mustChangePassword: true,
      firstName: 'Lucía',
      lastName: 'Fernández',
      createdAt: account?.createdAt.toISOString(),
    });
  });

  it('un cliente dado de baja muestra su cuenta inactiva', async () => {
    const { customer } = await seedCustomer({ active: false });

    const res = await get(customer.id, 'ADMIN').expect(200);

    expect(res.body.active).toBe(false);
  });

  it('CA-CC.3: sin cuenta → 404; inexistente → 404', async () => {
    const { customer } = await seedCustomer();

    const without = await get(customer.id, 'ADMIN').expect(404);
    expect(without.body.message).toBe('El cliente no tiene cuenta.');

    const missing = await get(999999, 'ADMIN').expect(404);
    expect(missing.body.message).toBe('No existe el cliente.');
  });

  it('CA-CC.4: Cajero y Cliente → 403; sin token → 401', async () => {
    const { customer } = await seedCustomer({});

    expect((await get(customer.id, 'CASHIER').expect(403)).body.code).toBe('FORBIDDEN');
    expect((await get(customer.id, 'CUSTOMER').expect(403)).body.code).toBe('FORBIDDEN');
    await get(customer.id).expect(401);
  });

  it('un id que no es un número → 400', async () => {
    await get('abc', 'ADMIN').expect(400);
  });
});
