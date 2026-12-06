import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AccessTokenIssuer } from '../src/auth/domain/port/access-token-issuer.js';
import type { AuthRole } from '../src/auth/domain/auth-role.js';
import { toArgentinaDateString } from '../src/shared/time/argentina-date.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const argentinaDay = (offsetDays: number) => toArgentinaDateString(new Date(Date.now() + offsetDays * DAY_MS));
const dateOnly = (value: string) => new Date(`${value}T00:00:00.000Z`);

// GET /api/recompensas/publicas: las recompensas que muestra la landing de La Vitto (decisión de Denise;
// no está en el contrato). Sin iniciar sesión, solo las disponibles, de la más nueva a la más vieja y
// como máximo 6, con nombre, descripción, puntos y foto.
describe('Recompensas públicas de la landing (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

    // Mismo mecanismo que rewards-catalog.e2e-spec.ts: el token se arma con los headers de test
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
    await prisma.redemption.deleteMany();
    await prisma.reward.deleteMany();
    await app.close();
  });

  beforeEach(async () => {
    await prisma.redemption.deleteMany();
    await prisma.reward.deleteMany();
  });

  let minute = 0;
  // Cada una se crea un minuto después de la anterior, para que el orden no dependa del reloj
  async function seedReward(data: Partial<Prisma.RewardUncheckedCreateInput> & { name: string }) {
    minute += 1;
    return await prisma.reward.create({
      data: { points: 150, stock: 20, createdAt: new Date(Date.UTC(2026, 9, 1, 12, minute)), ...data },
    });
  }

  it('sin iniciar sesión: solo las disponibles, de la más nueva a la más vieja, con nombre, descripción, puntos y foto', async () => {
    await seedReward({ name: 'Café', points: 150, description: 'Café chico con medialuna.', photoUrl: 'https://res.cloudinary.com/demo/cafe.jpg', photoPublicId: 'cafe' });
    await seedReward({ name: 'Agotada', stock: 0, status: 'DISABLED', disabledReason: 'OUT_OF_STOCK' });
    await seedReward({ name: 'Inactiva', status: 'INACTIVE' });
    await seedReward({ name: 'Dada de baja', status: 'DELETED', deletedAt: new Date() });
    await seedReward({ name: 'Vencida sin marcar', expiresAt: dateOnly(argentinaDay(-1)) });
    await seedReward({ name: 'Sin stock sin marcar', stock: 0 });
    await seedReward({ name: 'Pizza', points: 900, stock: null, expiresAt: dateOnly(argentinaDay(0)) });

    const res = await request(app.getHttpServer()).get('/api/recompensas/publicas').expect(200);

    expect(res.body).toEqual([
      { id: expect.any(Number), name: 'Pizza', description: null, points: 900, photoUrl: null },
      {
        id: expect.any(Number),
        name: 'Café',
        description: 'Café chico con medialuna.',
        points: 150,
        photoUrl: 'https://res.cloudinary.com/demo/cafe.jpg',
      },
    ]);
  });

  it('devuelve como máximo las 6 últimas creadas', async () => {
    for (let i = 1; i <= 8; i++) await seedReward({ name: `Recompensa ${i}` });

    const res = await request(app.getHttpServer()).get('/api/recompensas/publicas').expect(200);

    expect(res.body.map((r: { name: string }) => r.name)).toEqual([
      'Recompensa 8',
      'Recompensa 7',
      'Recompensa 6',
      'Recompensa 5',
      'Recompensa 4',
      'Recompensa 3',
    ]);
  });

  it('sin ninguna disponible responde una lista vacía', async () => {
    await seedReward({ name: 'Inactiva', status: 'INACTIVE' });
    const res = await request(app.getHttpServer()).get('/api/recompensas/publicas').expect(200);
    expect(res.body).toEqual([]);
  });

  it.each<AuthRole>(['ADMIN', 'CASHIER', 'CUSTOMER'])('con sesión de %s también responde 200', async (role) => {
    await seedReward({ name: 'Café' });
    const res = await request(app.getHttpServer())
      .get('/api/recompensas/publicas')
      .set('x-test-auth-role', role)
      .expect(200);
    expect(res.body).toHaveLength(1);
  });

  it('el resto de /recompensas sigue cerrado sin sesión', async () => {
    await request(app.getHttpServer()).get('/api/recompensas').expect(401);
    await request(app.getHttpServer()).get('/api/recompensas/disponibles').expect(401);
  });
});
