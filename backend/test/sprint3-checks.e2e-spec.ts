import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { deletePointsMovements } from './delete-points-movements.js';

// A-03 (contrato S3 §3.12): CHECK de consumptions, points_lots, customer_points y los umbrales de
// nivel. Están escritos a mano en la migración: este test confirma que existen y que la base rechaza
// lo que corresponde.
describe('CHECK del Sprint 3 (e2e, A-03)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let customerId: number;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await cleanDatabase();
    await app.close();
  });

  beforeEach(async () => {
    await cleanDatabase();
    const customer = await prisma.customer.create({
      data: {
        firstName: 'Carolina',
        lastName: 'Fernández',
        documentType: 'DNI',
        documentNumber: '38456123',
        email: 'carolina@vitto.club',
      },
    });
    customerId = customer.id;
  });

  async function cleanDatabase() {
    await deletePointsMovements(prisma);
    await prisma.pointsLot.deleteMany();
    await prisma.customerPoints.deleteMany();
    await prisma.redemption.deleteMany();
    await prisma.reward.deleteMany();
    await prisma.consumption.deleteMany();
    await prisma.session.deleteMany();
    await prisma.account.deleteMany();
    await prisma.employee.deleteMany();
    await prisma.customer.deleteMany();
  }

  const insertLot = (initialPoints: number, remainingPoints: number) =>
    prisma.pointsLot.create({
      data: { customerId, initialPoints, remainingPoints, expiresAt: new Date('2027-12-01T15:00:00.000Z') },
    });

  // Los CHECK se evalúan antes que las claves foráneas: alcanza con ids que no existen
  const insertConsumption = (overrides: Record<string, unknown>) =>
    prisma.consumption.create({
      data: {
        customerId,
        amount: 1000,
        points: 10,
        configurationVersion: 999999,
        baseAmount: 1000,
        pointsAwarded: 10,
        registeredByAccountId: 999999,
        registeredByName: 'Bruno Pérez',
        ...overrides,
      },
    });

  it('los CHECK existen en la base', async () => {
    const checks = await prisma.$queryRaw<{ conname: string }[]>`
      SELECT conname FROM pg_constraint WHERE contype = 'c'
    `;
    expect(checks.map((row) => row.conname)).toEqual(
      expect.arrayContaining([
        'consumptions_amount_check',
        'consumptions_points_check',
        'consumptions_void_fields_check',
        'points_lots_initial_points_check',
        'points_lots_remaining_points_check',
        'customer_points_debt_check',
        'customer_points_lifetime_points_check',
        'loyalty_program_configurations_level_thresholds_check',
      ]),
    );
  });

  it.each([
    ['monto 0', { amount: 0 }, /consumptions_amount_check/],
    ['puntos negativos', { points: -1 }, /consumptions_points_check/],
    ['bonificación negativa', { bonusPoints: -1 }, /consumptions_points_check/],
    ['registrado con fecha de anulación', { voidedAt: new Date() }, /consumptions_void_fields_check/],
    ['anulado sin sus datos', { status: 'VOIDED' }, /consumptions_void_fields_check/],
  ])('rechaza un consumo con %s', async (_name, overrides, constraint) => {
    await expect(insertConsumption(overrides)).rejects.toThrow(constraint);
    expect(await prisma.consumption.count()).toBe(0);
  });

  it('rechaza lotes sin puntos, con saldo negativo o mayor que el inicial', async () => {
    await expect(insertLot(0, 0)).rejects.toThrow(/points_lots_(initial|remaining)_points_check/);
    await expect(insertLot(10, -1)).rejects.toThrow(/points_lots_remaining_points_check/);
    await expect(insertLot(10, 11)).rejects.toThrow(/points_lots_remaining_points_check/);
    await insertLot(10, 0);
    expect(await prisma.pointsLot.count()).toBe(1);
  });

  it('rechaza deuda o acumulados negativos, y acepta un saldo negativo', async () => {
    await expect(prisma.customerPoints.create({ data: { customerId, debt: -1 } })).rejects.toThrow(
      /customer_points_debt_check/,
    );
    await expect(prisma.customerPoints.create({ data: { customerId, lifetimePoints: -1 } })).rejects.toThrow(
      /customer_points_lifetime_points_check/,
    );
    await prisma.customerPoints.create({ data: { customerId, balance: -50, debt: 50 } });
    expect(await prisma.customerPoints.count()).toBe(1);
  });

  it.each([
    [0, 800],
    [800, 800],
  ])('rechaza los umbrales de nivel Plata %i y Oro %i', async (silverMinPoints, goldMinPoints) => {
    // Una versión inactiva, para no chocar con la activa
    await expect(
      prisma.loyaltyProgramConfiguration.create({
        data: { version: 999999, isActive: false, silverMinPoints, goldMinPoints },
      }),
    ).rejects.toThrow(/loyalty_program_configurations_level_thresholds_check/);
  });
});
