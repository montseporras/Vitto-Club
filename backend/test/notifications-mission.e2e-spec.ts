import { INestApplication, ValidationPipe } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { BackgroundTasks } from '../src/notifications/application/background-tasks.js';
import {
  EmailSender,
  type EmailMessage,
  type EmailSendResult,
} from '../src/notifications/domain/port/email-sender.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AccessTokenIssuer } from '../src/auth/domain/port/access-token-issuer.js';
import type { AuthRole } from '../src/auth/domain/auth-role.js';
import { MISSION_COMPLETED, type MissionCompletedEvent } from '../src/shared/events/domain-events.js';
import { toArgentinaDateString } from '../src/shared/time/argentina-date.js';
import { deleteNotifications } from './delete-notifications.js';
import { deletePointsMovements } from './delete-points-movements.js';

// Proveedor de correo de mentira: los e2e nunca llaman a Resend. Se puede hacer fallar.
class FakeEmailSender extends EmailSender {
  readonly sent: EmailMessage[] = [];
  result: EmailSendResult | Error = 'SENT';

  async send(message: EmailMessage): Promise<EmailSendResult> {
    this.sent.push(message);
    if (this.result instanceof Error) throw this.result;
    return this.result;
  }
}

const CURRENT_MONTH = toArgentinaDateString(new Date()).slice(0, 7);
const monthDate = (month: string) => new Date(`${month}-01T00:00:00.000Z`);

const DEFAULT_MISSION_TEMPLATE = {
  subject: '¡Completaste una misión!',
  body: '¡Bien, {nombre}! Completaste la misión {mision}. Entrá a Vitto Club para ver tu recompensa.',
} as const;

// US-50 (CA-50.1 a CA-50.4, contrato S5 §3.8 y §3.2): el correo MISSION al completarse una misión, a través de
// POST /consumos y contra Postgres real. Nunca llama a Resend.
describe('Notificar avance de misiones (e2e, US-50)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let background: BackgroundTasks;
  let emitter: EventEmitter2;
  let email: FakeEmailSender;
  let admin: { employee: { id: number }; account: { id: number } };
  // La auditoría es solo inserción: no se borra, se mira desde el último id
  let lastAuditId = 0;

  beforeAll(async () => {
    email = new FakeEmailSender();
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EmailSender)
      .useValue(email)
      .compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

    const issuer = moduleFixture.get(AccessTokenIssuer, { strict: false });
    app.use(async (req: Request, _res: Response, next: NextFunction) => {
      const role = req.header('x-test-auth-role') as AuthRole | undefined;
      if (role) {
        const token = await issuer.issue({
          accountId: Number(req.header('x-test-account-id') ?? 1),
          role,
          ...(req.header('x-test-employee-id') ? { employeeId: Number(req.header('x-test-employee-id')) } : {}),
        });
        req.headers.authorization = `Bearer ${token}`;
      }
      next();
    });

    await app.init();
    prisma = app.get(PrismaService);
    background = app.get(BackgroundTasks);
    emitter = app.get(EventEmitter2);
  });

  afterAll(async () => {
    await restoreTemplate();
    await cleanDatabase();
    await app.close();
  });

  async function restoreTemplate() {
    await prisma.notificationTemplate.update({
      where: { type: 'MISSION' },
      data: { active: true, ...DEFAULT_MISSION_TEMPLATE },
    });
  }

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
    await prisma.loyaltyProgramConfiguration.deleteMany();
  }

  beforeEach(async () => {
    await restoreTemplate();
    await cleanDatabase();
    email.sent.length = 0;
    email.result = 'SENT';
    await prisma.loyaltyProgramConfiguration.create({
      data: {
        version: 1,
        baseAmount: 1000,
        pointsAwarded: 10,
        silverMinPoints: 300,
        goldMinPoints: 800,
        pointsExpirationMonths: 12,
        isActive: true,
      },
    });
    const employee = await prisma.employee.create({
      data: { firstName: 'Valeria', lastName: 'Vitto', phone: '3510000000', email: 'admin@vitto.club', role: 'ADMIN', isActive: true },
    });
    const account = await prisma.account.create({
      data: { email: 'admin@vitto.club', passwordHash: 'hashed:secreta123', role: 'ADMIN', isActive: true, employeeId: employee.id },
    });
    admin = { employee, account };
    lastAuditId = (await prisma.auditLog.findFirst({ orderBy: { id: 'desc' } }))?.id ?? 0;
  });

  const headers = () => ({
    'x-test-auth-role': 'ADMIN',
    'x-test-account-id': String(admin.account.id),
    'x-test-employee-id': String(admin.employee.id),
  });

  const registerConsumption = (customerId: number, amount = 1000) =>
    request(app.getHttpServer()).post('/api/consumos').set(headers()).send({ customerId, amount });

  const missionNotifications = () => prisma.notification.findMany({ where: { type: 'MISSION' }, orderBy: { id: 'asc' } });

  async function seedCustomer() {
    return await prisma.customer.create({
      data: { firstName: 'Carolina', lastName: 'Fernández', documentType: 'DNI', documentNumber: '38456123', email: 'carolina@vitto.club' },
    });
  }

  // Una misión de cantidad de consumos, en curso este mes y sin condiciones de día ni de hora
  async function seedMission(name: string, target: number) {
    return await prisma.mission.create({
      data: {
        name,
        objectiveType: 'CONSUMPTION_COUNT',
        target,
        rewardPoints: 50,
        daysOfWeek: [],
        startMonth: monthDate(CURRENT_MONTH),
        status: 'ACTIVE',
      },
    });
  }

  it('CA-50.1: al completar la misión con un consumo, manda MISSION con {nombre} y {mision} y lo registra SENT', async () => {
    const customer = await seedCustomer();
    const mission = await seedMission('Vení 2 veces', 2);

    await registerConsumption(customer.id).expect(201);
    const second = await registerConsumption(customer.id).expect(201);
    await background.idle();

    expect(second.body.completedMissions).toHaveLength(1);
    const assignment = await prisma.customerMission.findFirstOrThrow({ where: { missionId: mission.id, customerId: customer.id } });
    expect(email.sent).toHaveLength(1);
    expect(email.sent[0]).toMatchObject({ to: 'carolina@vitto.club', subject: '¡Completaste una misión!' });
    expect(email.sent[0]?.text).toContain('¡Bien, Carolina! Completaste la misión Vení 2 veces.');
    const rows = await missionNotifications();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      type: 'MISSION',
      channel: 'EMAIL',
      customerId: customer.id,
      recipient: 'carolina@vitto.club',
      subject: '¡Completaste una misión!',
      status: 'SENT',
      error: null,
      dedupeKey: `mission:${assignment.id}`,
    });
    expect(rows[0]?.body).toBe('¡Bien, Carolina! Completaste la misión Vení 2 veces. Entrá a Vitto Club para ver tu recompensa.');
  });

  it('sin completar no manda nada: el aviso es solo del cumplimiento', async () => {
    const customer = await seedCustomer();
    await seedMission('Vení 2 veces', 2);

    await registerConsumption(customer.id).expect(201);
    await background.idle();

    expect(email.sent).toEqual([]);
    expect(await missionNotifications()).toEqual([]);
  });

  it('CA-50.3: una Completada no suma más, así que un consumo más no repite el correo', async () => {
    const customer = await seedCustomer();
    await seedMission('Una vez', 1);

    await registerConsumption(customer.id).expect(201);
    await registerConsumption(customer.id).expect(201);
    await background.idle();

    expect(email.sent).toHaveLength(1);
    expect(await missionNotifications()).toHaveLength(1);
  });

  it('CA-50.3: si el mismo evento llega dos veces, queda un solo correo y una sola fila', async () => {
    const customer = await seedCustomer();
    const mission = await seedMission('Una vez', 1);
    await registerConsumption(customer.id).expect(201);
    await background.idle();
    const assignment = await prisma.customerMission.findFirstOrThrow({ where: { missionId: mission.id, customerId: customer.id } });
    const event: MissionCompletedEvent = {
      customerMissionId: assignment.id,
      missionId: mission.id,
      customerId: customer.id,
      missionName: 'Una vez',
      rewardPoints: 50,
      period: CURRENT_MONTH,
    };

    await emitter.emitAsync(MISSION_COMPLETED, event);
    await background.idle();

    expect(email.sent).toHaveLength(1);
    expect(await missionNotifications()).toHaveLength(1);
  });

  it('dos misiones completadas por el mismo consumo mandan un correo cada una', async () => {
    const customer = await seedCustomer();
    await seedMission('Primera', 1);
    await seedMission('Segunda', 1);

    const res = await registerConsumption(customer.id).expect(201);
    await background.idle();

    expect(res.body.completedMissions).toHaveLength(2);
    expect(email.sent).toHaveLength(2);
    expect((await missionNotifications()).map((row) => row.dedupeKey)).toHaveLength(2);
  });

  it('CA-50.2: si el proveedor de correo falla, el consumo y la misión quedan y la fila es FAILED', async () => {
    const customer = await seedCustomer();
    const mission = await seedMission('Una vez', 1);
    email.result = new Error('Resend caído');

    const res = await registerConsumption(customer.id).expect(201);
    await background.idle();

    expect(res.body.completedMissions).toHaveLength(1);
    expect(await prisma.consumption.count({ where: { customerId: customer.id } })).toBe(1);
    const assignment = await prisma.customerMission.findFirstOrThrow({ where: { missionId: mission.id, customerId: customer.id } });
    expect(assignment.status).toBe('COMPLETED');
    const rows = await missionNotifications();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: 'FAILED', error: 'Resend caído' });
  });

  it('CA-50.4: con el tipo desactivado, el consumo sale igual y queda SKIPPED sin mandar correo', async () => {
    const customer = await seedCustomer();
    await seedMission('Una vez', 1);
    await prisma.notificationTemplate.update({ where: { type: 'MISSION' }, data: { active: false } });

    await registerConsumption(customer.id).expect(201);
    await background.idle();

    expect(email.sent).toEqual([]);
    const rows = await missionNotifications();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: 'SKIPPED' });
  });

  it('CA-50.4: respeta el texto que guardó el Administrador', async () => {
    const customer = await seedCustomer();
    await seedMission('Una vez', 1);
    await prisma.notificationTemplate.update({
      where: { type: 'MISSION' },
      data: { subject: 'Misión lograda', body: '{nombre}, lo lograste: {mision}' },
    });

    await registerConsumption(customer.id).expect(201);
    await background.idle();

    expect(email.sent[0]).toMatchObject({ subject: 'Misión lograda' });
    expect(email.sent[0]?.text).toContain('Carolina, lo lograste: Una vez');
  });

  it('no se audita (S5-28): el envío no deja ninguna fila de auditoría', async () => {
    const customer = await seedCustomer();
    await seedMission('Una vez', 1);

    await registerConsumption(customer.id).expect(201);
    await background.idle();

    const rows = await prisma.auditLog.findMany({ where: { id: { gt: lastAuditId } }, orderBy: { id: 'asc' } });
    expect(rows.map((row) => row.actionCode)).toEqual(['CONSUMPTION_REGISTERED', 'MISSION_COMPLETED']);
  });

  it('anular el consumo no manda ningún correo de misión', async () => {
    const customer = await seedCustomer();
    await seedMission('Vení 2 veces', 2);
    const first = await registerConsumption(customer.id).expect(201);
    await background.idle();

    await request(app.getHttpServer())
      .patch(`/api/consumos/${first.body.consumption.code}/anular`)
      .set(headers())
      .send({ reason: 'Error de carga' })
      .expect(200);
    await background.idle();

    expect(email.sent).toEqual([]);
    expect(await missionNotifications()).toEqual([]);
  });
});
