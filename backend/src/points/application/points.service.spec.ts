import { ExpiredLot, PointsService } from './points.service.js';
import { PointsLot } from '../domain/points-lot.js';
import { InsufficientBalanceError } from '../domain/errors/insufficient-balance.error.js';
import {
  ActiveLoyaltyConfiguration,
  CustomerPointsBalance,
  ExpirationCustomer,
  ExpiredLotCandidate,
  InsertedMovement,
  InsertMovementData,
  PointsRepository,
} from '../domain/port/points.repository.js';
import { TransactionRunner } from '../domain/port/transaction-runner.js';

class FakePointsRepository implements PointsRepository {
  readonly balances = new Map<number, CustomerPointsBalance>();
  readonly lots = new Map<number, PointsLot>();
  readonly movements: InsertMovementData[] = [];
  private nextLotId = 1;
  activeConfig: ActiveLoyaltyConfiguration | null = {
    pointsExpirationMonths: 12,
    silverMinPoints: 300,
    goldMinPoints: 800,
    bronzeBenefit: null,
    silverBenefit: null,
    goldBenefit: null,
  };

  // Helper de test: carga un saldo inicial conocido (simula que ya hubo movimientos antes).
  seedBalance(data: CustomerPointsBalance): void {
    this.balances.set(data.customerId, { ...data });
  }

  // Helper de test: carga un lote ACTIVE ya persistido con un id conocido.
  seedLot(data: {
    id: number;
    customerId: number;
    consumptionId: number | null;
    initialPoints: number;
    remainingPoints: number;
    accreditedAt: Date;
    expiresAt: Date;
  }): void {
    const lot = PointsLot.reconstruct({ ...data, status: 'ACTIVE' });
    this.lots.set(data.id, lot);
    if (data.id >= this.nextLotId) this.nextLotId = data.id + 1;
  }

  async lockOrCreateBalance(customerId: number): Promise<CustomerPointsBalance> {
    let balance = this.balances.get(customerId);
    if (!balance) {
      balance = { customerId, balance: 0, debt: 0, lifetimePoints: 0 };
      this.balances.set(customerId, balance);
    }
    return { ...balance };
  }

  async findBalance(customerId: number): Promise<CustomerPointsBalance | null> {
    const balance = this.balances.get(customerId);
    return balance ? { ...balance } : null;
  }

  async updateBalance(
    customerId: number,
    data: { balance: number; debt: number; lifetimePoints: number },
  ): Promise<void> {
    this.balances.set(customerId, { customerId, ...data });
  }

  async findActiveLotsByCustomerId(customerId: number): Promise<PointsLot[]> {
    return [...this.lots.values()]
      .filter((lot) => lot.getCustomerId() === customerId && lot.isActive())
      .sort((a, b) => a.getExpiresAt().getTime() - b.getExpiresAt().getTime());
  }

  async findLotByConsumptionId(consumptionId: number): Promise<PointsLot | null> {
    return [...this.lots.values()].find((lot) => lot.getConsumptionId() === consumptionId) ?? null;
  }

  async createLot(lot: PointsLot): Promise<PointsLot> {
    const id = this.nextLotId++;
    const created = PointsLot.reconstruct({
      id,
      customerId: lot.getCustomerId(),
      consumptionId: lot.getConsumptionId(),
      initialPoints: lot.getInitialPoints(),
      remainingPoints: lot.getRemainingPoints(),
      accreditedAt: lot.getAccreditedAt(),
      expiresAt: lot.getExpiresAt(),
      status: lot.getStatus(),
    });
    this.lots.set(id, created);
    return created;
  }

  async updateLot(lot: PointsLot): Promise<void> {
    this.lots.set(lot.getId() as number, lot);
  }

  // Cuándo se creó cada movimiento (para existsMovementBetween). Los de los tests se cargan con seedMovementAt
  readonly movementDates: { customerId: number; type: string; createdAt: Date }[] = [];

  seedMovementAt(customerId: number, type: string, createdAt: Date): void {
    this.movementDates.push({ customerId, type, createdAt });
  }

  async insertMovement(data: InsertMovementData): Promise<InsertedMovement> {
    this.movements.push(data);
    this.movementDates.push({ customerId: data.customerId, type: data.type, createdAt: new Date() });
    return { id: this.movements.length, createdAt: new Date('2026-10-16T18:12:00.000Z') };
  }

  async findActiveLoyaltyConfiguration(): Promise<ActiveLoyaltyConfiguration | null> {
    return this.activeConfig;
  }

  // US-25: clientes dados de baja (se excluyen del vencimiento) y lotes bloqueados por otra
  // instancia del proceso (SKIP LOCKED)
  readonly inactiveCustomers = new Set<number>();
  readonly lockedByOtherInstance = new Set<number>();

  async findExpiredLotCandidates(now: Date): Promise<ExpiredLotCandidate[]> {
    return [...this.lots.entries()]
      .filter(
        ([, lot]) =>
          lot.isActive() &&
          lot.getRemainingPoints() > 0 &&
          lot.getExpiresAt().getTime() <= now.getTime() &&
          !this.inactiveCustomers.has(lot.getCustomerId()),
      )
      .sort(([, a], [, b]) => a.getExpiresAt().getTime() - b.getExpiresAt().getTime())
      .map(([lotId, lot]) => ({ lotId, customerId: lot.getCustomerId() }));
  }

  async lockLotForExpiration(lotId: number): Promise<PointsLot | null> {
    if (this.lockedByOtherInstance.has(lotId)) return null;
    return this.lots.get(lotId) ?? null;
  }

  async findExpirationCustomer(customerId: number): Promise<ExpirationCustomer> {
    return {
      id: customerId,
      firstName: 'Carolina',
      lastName: 'Fernández',
      documentType: 'DNI',
      documentNumber: '38456123',
    };
  }

  // US-47: lotes ACTIVE con saldo, de clientes activos, que vencen en (from, to]
  async findLotsExpiringBetween(from: Date, to: Date) {
    return [...this.lots.entries()]
      .filter(
        ([, lot]) =>
          lot.isActive() &&
          lot.getRemainingPoints() > 0 &&
          lot.getExpiresAt().getTime() > from.getTime() &&
          lot.getExpiresAt().getTime() <= to.getTime() &&
          !this.inactiveCustomers.has(lot.getCustomerId()),
      )
      .sort(([idA, a], [idB, b]) => a.getExpiresAt().getTime() - b.getExpiresAt().getTime() || idA - idB)
      .map(([lotId, lot]) => ({
        lotId,
        customerId: lot.getCustomerId(),
        remainingPoints: lot.getRemainingPoints(),
        expiresAt: lot.getExpiresAt(),
      }));
  }

  // US-48: ¿hay un movimiento de ese tipo creado en [from, to)?
  async existsMovementBetween(customerId: number, type: string, from: Date, to: Date) {
    return this.movementDates.some(
      (movement) =>
        movement.customerId === customerId &&
        movement.type === type &&
        movement.createdAt.getTime() >= from.getTime() &&
        movement.createdAt.getTime() < to.getTime(),
    );
  }
}

class PassthroughTransactionRunner implements TransactionRunner {
  async run<T>(fn: () => Promise<T>): Promise<T> {
    return fn();
  }
}

describe('PointsService', () => {
  let repository: FakePointsRepository;
  let service: PointsService;
  const performedBy = { accountId: 12, name: 'Ana Pereyra' };

  beforeEach(() => {
    repository = new FakePointsRepository();
    service = new PointsService(repository, new PassthroughTransactionRunner());
  });

  describe('acreditar (CA-BASE.3)', () => {
    it('acreditar sin deuda: crea un lote nuevo con toda la vigencia vigente', async () => {
      const before = new Date();
      const result = await service.acreditar({
        customerId: 101,
        points: 500,
        consumptionId: 141,
        performedBy,
      });

      expect(result).toEqual({
        balanceBefore: 0,
        balanceAfter: 500,
        lifetimePointsBefore: 0,
        lifetimePointsAfter: 500,
        levelBefore: 'BRONZE',
        levelAfter: 'SILVER',
      });
      const lots = await repository.findActiveLotsByCustomerId(101);
      expect(lots).toHaveLength(1);
      expect(lots[0].getInitialPoints()).toBe(500);
      // Vigencia snapshot: 12 meses desde que se acreditó (configuración de prueba).
      const expectedExpiresAt = new Date(lots[0].getAccreditedAt().getTime());
      expectedExpiresAt.setUTCMonth(expectedExpiresAt.getUTCMonth() + 12);
      expect(lots[0].getAccreditedAt().getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(lots[0].getExpiresAt()).toEqual(expectedExpiresAt);
      expect(repository.movements).toEqual([
        {
          customerId: 101,
          type: 'CONSUMPTION_CREDIT',
          points: 500,
          balanceAfter: 500,
          consumptionId: 141,
          lotId: lots[0].getId(),
          performedByAccountId: 12,
          performedByName: 'Ana Pereyra',
        },
      ]);
    });

    it('acreditar con deuda menor que lo acreditado: cancela toda la deuda y crea un lote con el resto', async () => {
      repository.seedBalance({ customerId: 101, balance: -100, debt: 100, lifetimePoints: 900 });

      const result = await service.acreditar({
        customerId: 101,
        points: 500,
        consumptionId: 141,
        performedBy,
      });

      expect(result.balanceBefore).toBe(-100);
      expect(result.balanceAfter).toBe(400);
      const balance = await repository.findBalance(101);
      expect(balance?.debt).toBe(0);
      const lots = await repository.findActiveLotsByCustomerId(101);
      expect(lots[0].getInitialPoints()).toBe(400); // 500 - 100 cancelados
    });

    it('acreditar con deuda mayor que lo acreditado: no crea lote, solo reduce la deuda', async () => {
      repository.seedBalance({ customerId: 101, balance: -600, debt: 600, lifetimePoints: 900 });

      const result = await service.acreditar({
        customerId: 101,
        points: 500,
        consumptionId: 141,
        performedBy,
      });

      expect(result.balanceAfter).toBe(-100); // -600 + 500
      expect(result.levelBefore).toBe('GOLD');
      expect(result.levelAfter).toBe('GOLD'); // ya estaba en Oro, no hay levelUp
      const balance = await repository.findBalance(101);
      expect(balance?.debt).toBe(100); // 600 - 500
      expect(await repository.findActiveLotsByCustomerId(101)).toHaveLength(0);
      expect(repository.movements[0].lotId).toBeNull();
    });

    it('acreditar no acepta amount con fecha fijada por otro: el consumptionId es el mismo que generó el lote', async () => {
      await service.acreditar({ customerId: 101, points: 500, consumptionId: 141, performedBy });

      const lot = await repository.findLotByConsumptionId(141);
      expect(lot).not.toBeNull();
      expect(lot?.getConsumptionId()).toBe(141);
    });

    it('D-07: un consumo de 0 puntos no deja movimiento ni lote, y el saldo queda igual', async () => {
      repository.seedBalance({ customerId: 101, balance: 120, debt: 0, lifetimePoints: 120 });

      const result = await service.acreditar({ customerId: 101, points: 0, consumptionId: 142, performedBy });

      expect(result).toMatchObject({ balanceBefore: 120, balanceAfter: 120, levelBefore: 'BRONZE', levelAfter: 'BRONZE' });
      expect(repository.movements).toEqual([]);
      expect(await repository.findActiveLotsByCustomerId(101)).toHaveLength(0);
      expect(await repository.findBalance(101)).toMatchObject({ balance: 120, debt: 0, lifetimePoints: 120 });
    });
  });

  describe('acreditarBonificacion (CA-B5.5, contrato S5 §2.7)', () => {
    it('MISSION_REWARD sin deuda: crea un lote con la vigencia vigente, deja el movimiento a nombre del Sistema y NO toca los acumulados', async () => {
      repository.seedBalance({ customerId: 101, balance: 40, debt: 0, lifetimePoints: 250 });
      const before = new Date();

      const result = await service.acreditarBonificacion({
        customerId: 101,
        type: 'MISSION_REWARD',
        points: 100,
        customerMissionId: 9,
      });

      expect(result).toEqual({
        balanceBefore: 40,
        balanceAfter: 140,
        lifetimePointsBefore: 250,
        lifetimePointsAfter: 250,
      });
      // lifetimePoints igual: el nivel no cambia (S5-9)
      expect(await repository.findBalance(101)).toMatchObject({ balance: 140, debt: 0, lifetimePoints: 250 });
      const lots = await repository.findActiveLotsByCustomerId(101);
      expect(lots).toHaveLength(1);
      expect(lots[0].getInitialPoints()).toBe(100);
      expect(lots[0].getConsumptionId()).toBeNull();
      const expectedExpiresAt = new Date(lots[0].getAccreditedAt().getTime());
      expectedExpiresAt.setUTCMonth(expectedExpiresAt.getUTCMonth() + 12);
      expect(lots[0].getAccreditedAt().getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(lots[0].getExpiresAt()).toEqual(expectedExpiresAt);
      expect(repository.movements).toEqual([
        {
          customerId: 101,
          type: 'MISSION_REWARD',
          points: 100,
          balanceAfter: 140,
          consumptionId: null,
          lotId: lots[0].getId(),
          customerMissionId: 9,
          performedByAccountId: null,
          performedByName: 'Sistema',
        },
      ]);
    });

    it('BIRTHDAY_BONUS con deuda menor que el regalo: cancela primero la deuda y el lote es por el resto', async () => {
      repository.seedBalance({ customerId: 101, balance: -30, debt: 30, lifetimePoints: 500 });

      const result = await service.acreditarBonificacion({ customerId: 101, type: 'BIRTHDAY_BONUS', points: 100 });

      expect(result.balanceAfter).toBe(70); // -30 + 100
      expect(await repository.findBalance(101)).toMatchObject({ balance: 70, debt: 0, lifetimePoints: 500 });
      const lots = await repository.findActiveLotsByCustomerId(101);
      expect(lots[0].getInitialPoints()).toBe(70); // 100 - 30 de deuda
      expect(repository.movements[0]).toMatchObject({
        type: 'BIRTHDAY_BONUS',
        points: 100,
        balanceAfter: 70,
        customerMissionId: null,
        performedByAccountId: null,
        performedByName: 'Sistema',
      });
    });

    it('con deuda mayor que el regalo: no crea lote, solo reduce la deuda, y el movimiento queda sin lote', async () => {
      repository.seedBalance({ customerId: 101, balance: -300, debt: 300, lifetimePoints: 900 });

      const result = await service.acreditarBonificacion({ customerId: 101, type: 'BIRTHDAY_BONUS', points: 100 });

      expect(result.balanceAfter).toBe(-200);
      expect(await repository.findBalance(101)).toMatchObject({ balance: -200, debt: 200, lifetimePoints: 900 });
      expect(await repository.findActiveLotsByCustomerId(101)).toHaveLength(0);
      expect(repository.movements[0].lotId).toBeNull();
    });

    it.each([
      ['0 puntos', { type: 'BIRTHDAY_BONUS' as const, points: 0 }],
      ['puntos negativos', { type: 'BIRTHDAY_BONUS' as const, points: -5 }],
      ['puntos con decimales', { type: 'BIRTHDAY_BONUS' as const, points: 10.5 }],
      ['MISSION_REWARD sin la asignación', { type: 'MISSION_REWARD' as const, points: 100 }],
      ['BIRTHDAY_BONUS con una asignación', { type: 'BIRTHDAY_BONUS' as const, points: 100, customerMissionId: 9 }],
    ])('rechaza %s y no escribe nada', async (_name, input) => {
      await expect(service.acreditarBonificacion({ customerId: 101, ...input })).rejects.toThrow();

      expect(repository.movements).toEqual([]);
      expect(await repository.findBalance(101)).toBeNull();
      expect(await repository.findActiveLotsByCustomerId(101)).toHaveLength(0);
    });
  });

  describe('acreditarBonificacionUnaVez (US-48, CA-48.5)', () => {
    const year2026 = { from: new Date('2026-01-01T03:00:00.000Z'), to: new Date('2027-01-01T03:00:00.000Z') };
    const birthday = { customerId: 101, type: 'BIRTHDAY_BONUS' as const, points: 100 };

    it('la primera vez del período acredita igual que acreditarBonificacion', async () => {
      repository.seedBalance({ customerId: 101, balance: 40, debt: 0, lifetimePoints: 250 });

      const result = await service.acreditarBonificacionUnaVez(birthday, year2026);

      expect(result).toEqual({ balanceBefore: 40, balanceAfter: 140, lifetimePointsBefore: 250, lifetimePointsAfter: 250 });
      expect(repository.movements).toHaveLength(1);
      expect(repository.movements[0]).toMatchObject({ type: 'BIRTHDAY_BONUS', points: 100, performedByName: 'Sistema' });
    });

    it('si en ese período ya hay un movimiento del mismo tipo: devuelve null y no cambia nada', async () => {
      repository.seedBalance({ customerId: 101, balance: 140, debt: 0, lifetimePoints: 250 });
      repository.seedMovementAt(101, 'BIRTHDAY_BONUS', new Date('2026-03-10T12:00:00.000Z'));

      const result = await service.acreditarBonificacionUnaVez(birthday, year2026);

      expect(result).toBeNull();
      expect(repository.movements).toEqual([]);
      expect(await repository.findBalance(101)).toMatchObject({ balance: 140, debt: 0, lifetimePoints: 250 });
      expect(await repository.findActiveLotsByCustomerId(101)).toHaveLength(0);
    });

    it('el regalo de otro año no cuenta: se acredita', async () => {
      repository.seedMovementAt(101, 'BIRTHDAY_BONUS', new Date('2025-11-13T12:00:00.000Z'));

      expect(await service.acreditarBonificacionUnaVez(birthday, year2026)).not.toBeNull();
    });

    it('los bordes del período: el límite inferior cuenta, el superior no', async () => {
      repository.seedMovementAt(101, 'BIRTHDAY_BONUS', year2026.to);
      expect(await service.acreditarBonificacionUnaVez(birthday, year2026)).not.toBeNull();

      const other = { ...birthday, customerId: 102 };
      repository.seedMovementAt(102, 'BIRTHDAY_BONUS', year2026.from);
      expect(await service.acreditarBonificacionUnaVez(other, year2026)).toBeNull();
    });

    it('un movimiento de otro tipo o de otro cliente no lo impide', async () => {
      repository.seedMovementAt(101, 'MISSION_REWARD', new Date('2026-03-10T12:00:00.000Z'));
      repository.seedMovementAt(102, 'BIRTHDAY_BONUS', new Date('2026-03-10T12:00:00.000Z'));

      expect(await service.acreditarBonificacionUnaVez(birthday, year2026)).not.toBeNull();
    });

    it('dos llamadas seguidas: la segunda no regala', async () => {
      expect(await service.acreditarBonificacionUnaVez(birthday, year2026)).not.toBeNull();
      expect(await service.acreditarBonificacionUnaVez(birthday, year2026)).toBeNull();

      expect(repository.movements).toHaveLength(1);
      expect((await repository.findBalance(101))?.balance).toBe(100);
    });

    it('valida igual que acreditarBonificacion: puntos enteros y positivos', async () => {
      await expect(service.acreditarBonificacionUnaVez({ ...birthday, points: 0 }, year2026)).rejects.toThrow();
      expect(repository.movements).toEqual([]);
    });
  });

  describe('lotesPorVencer (US-47, contrato S5 §3.8.1)', () => {
    const now = new Date('2026-11-13T12:00:00.000Z');
    const day = 24 * 60 * 60 * 1000;
    const lot = (id: number, customerId: number, remaining: number, expiresAt: Date) =>
      repository.seedLot({
        id,
        customerId,
        consumptionId: null,
        initialPoints: remaining,
        remainingPoints: remaining,
        accreditedAt: new Date('2025-11-13T12:00:00.000Z'),
        expiresAt,
      });

    it('devuelve los lotes que vencen entre ahora y dentro de 7 días, del que vence antes al que vence después', async () => {
      lot(1, 101, 150, new Date(now.getTime() + 6 * day));
      lot(2, 101, 80, new Date(now.getTime() + 2 * day));
      lot(3, 102, 30, new Date(now.getTime() + 4 * day));

      const result = await service.lotesPorVencer(now);

      expect(result.map((item) => item.lotId)).toEqual([2, 3, 1]);
      expect(result[0]).toEqual({ lotId: 2, customerId: 101, remainingPoints: 80, expiresAt: new Date(now.getTime() + 2 * day) });
    });

    it('los bordes: lo que vence justo ahora no entra; lo que vence justo a los 7 días sí; un milisegundo más, no', async () => {
      lot(1, 101, 10, now);
      lot(2, 101, 10, new Date(now.getTime() + 7 * day));
      lot(3, 101, 10, new Date(now.getTime() + 7 * day + 1));

      expect((await service.lotesPorVencer(now)).map((item) => item.lotId)).toEqual([2]);
    });

    it('no trae los que vencen más adelante, ni los ya vencidos, ni los sin saldo', async () => {
      lot(1, 101, 10, new Date(now.getTime() + 30 * day));
      lot(2, 101, 10, new Date(now.getTime() - day));
      lot(3, 101, 0, new Date(now.getTime() + 2 * day));

      expect(await service.lotesPorVencer(now)).toEqual([]);
    });

    it('no trae los de clientes dados de baja', async () => {
      lot(1, 101, 10, new Date(now.getTime() + 2 * day));
      lot(2, 102, 10, new Date(now.getTime() + 2 * day));
      repository.inactiveCustomers.add(102);

      expect((await service.lotesPorVencer(now)).map((item) => item.customerId)).toEqual([101]);
    });

    it('la cantidad de días se puede cambiar', async () => {
      lot(1, 101, 10, new Date(now.getTime() + 10 * day));

      expect(await service.lotesPorVencer(now, 7)).toEqual([]);
      expect(await service.lotesPorVencer(now, 14)).toHaveLength(1);
    });
  });

  describe('revertir (CA-BASE.4)', () => {
    it('D-07: anular un consumo de 0 puntos no deja movimiento y el saldo queda igual', async () => {
      repository.seedBalance({ customerId: 101, balance: 120, debt: 0, lifetimePoints: 120 });

      const result = await service.revertir({ customerId: 101, consumptionId: 142, totalPoints: 0, performedBy });

      expect(result).toEqual({ balanceBefore: 120, balanceAfter: 120, lifetimePointsBefore: 120, lifetimePointsAfter: 120 });
      expect(repository.movements).toEqual([]);
      expect(await repository.findBalance(101)).toMatchObject({ balance: 120, debt: 0, lifetimePoints: 120 });
    });

    it('revertir con el lote entero: no genera deuda', async () => {
      repository.seedBalance({ customerId: 101, balance: 500, debt: 0, lifetimePoints: 500 });
      repository.seedLot({
        id: 7,
        customerId: 101,
        consumptionId: 141,
        initialPoints: 500,
        remainingPoints: 500,
        accreditedAt: new Date('2026-10-16T18:40:00.000Z'),
        expiresAt: new Date('2027-10-16T18:40:00.000Z'),
      });

      const result = await service.revertir({
        customerId: 101,
        consumptionId: 141,
        totalPoints: 500,
        performedBy,
      });

      expect(result).toEqual({
        balanceBefore: 500,
        balanceAfter: 0,
        lifetimePointsBefore: 500,
        lifetimePointsAfter: 0,
      });
      const balance = await repository.findBalance(101);
      expect(balance?.debt).toBe(0);
      const lot = await repository.findLotByConsumptionId(141);
      expect(lot?.getStatus()).toBe('VOIDED');
      expect(lot?.getRemainingPoints()).toBe(0);
    });

    it('revertir con el lote parcialmente gastado: lo no recuperado se convierte en deuda', async () => {
      repository.seedBalance({ customerId: 101, balance: 200, debt: 0, lifetimePoints: 500 });
      repository.seedLot({
        id: 7,
        customerId: 101,
        consumptionId: 141,
        initialPoints: 500,
        remainingPoints: 200, // ya se gastaron 300 en otro lado (ajuste, por ejemplo)
        accreditedAt: new Date('2026-10-16T18:40:00.000Z'),
        expiresAt: new Date('2027-10-16T18:40:00.000Z'),
      });

      const result = await service.revertir({
        customerId: 101,
        consumptionId: 141,
        totalPoints: 500,
        performedBy,
      });

      expect(result.balanceAfter).toBe(-300); // 200 - 500
      const balance = await repository.findBalance(101);
      expect(balance?.debt).toBe(300); // lo que faltó recuperar del lote (500-200)
      const lot = await repository.findLotByConsumptionId(141);
      expect(lot?.getStatus()).toBe('VOIDED');
      expect(lot?.getRemainingPoints()).toBe(0);
    });

    it('revertir sin lote propio (todo fue a cancelar deuda al acreditar): todo pasa a deuda', async () => {
      repository.seedBalance({ customerId: 101, balance: 0, debt: 0, lifetimePoints: 500 });

      const result = await service.revertir({
        customerId: 101,
        consumptionId: 999,
        totalPoints: 500,
        performedBy,
      });

      expect(result.balanceAfter).toBe(-500);
      const balance = await repository.findBalance(101);
      expect(balance?.debt).toBe(500);
      expect(repository.movements[0].lotId).toBeNull();
    });
  });

  describe('ajustar ADD (CA-BASE.5)', () => {
    it('ADD sin deuda: crea un lote nuevo', async () => {
      const result = await service.ajustar({
        customerId: 101,
        direction: 'ADD',
        points: 350,
        reason: 'Regularización por anulación de consumo',
        performedBy,
      });

      expect(result).toEqual({
        balanceBefore: 0,
        balanceAfter: 350,
        movement: {
          id: 1,
          createdAt: new Date('2026-10-16T18:12:00.000Z'),
          points: 350,
          balanceAfter: 350,
          reason: 'Regularización por anulación de consumo',
          performedBy,
        },
      });
      const lots = await repository.findActiveLotsByCustomerId(101);
      expect(lots[0].getInitialPoints()).toBe(350);
    });

    it('ADD con deuda: regulariza a 0 sin crear lote si cancela justo la deuda', async () => {
      repository.seedBalance({ customerId: 101, balance: -350, debt: 350, lifetimePoints: 1000 });

      const result = await service.ajustar({
        customerId: 101,
        direction: 'ADD',
        points: 350,
        reason: 'Regularización por anulación de consumo',
        performedBy,
      });

      expect(result.balanceAfter).toBe(0);
      const balance = await repository.findBalance(101);
      expect(balance?.debt).toBe(0);
      expect(balance?.lifetimePoints).toBe(1000); // CA-BASE.7: el ajuste no toca lifetimePoints
      expect(await repository.findActiveLotsByCustomerId(101)).toHaveLength(0);
    });
  });

  describe('ajustar SUBTRACT (CA-BASE.5)', () => {
    const seedTwoLots = () => {
      repository.seedBalance({ customerId: 101, balance: 500, debt: 0, lifetimePoints: 500 });
      repository.seedLot({
        id: 1,
        customerId: 101,
        consumptionId: null,
        initialPoints: 200,
        remainingPoints: 200,
        accreditedAt: new Date('2026-01-01T00:00:00.000Z'),
        expiresAt: new Date('2026-06-01T00:00:00.000Z'), // vence primero
      });
      repository.seedLot({
        id: 2,
        customerId: 101,
        consumptionId: null,
        initialPoints: 300,
        remainingPoints: 300,
        accreditedAt: new Date('2026-02-01T00:00:00.000Z'),
        expiresAt: new Date('2026-12-01T00:00:00.000Z'), // vence después
      });
    };

    it('SUBTRACT FIFO: descuenta primero del lote que vence antes', async () => {
      seedTwoLots();

      const result = await service.ajustar({
        customerId: 101,
        direction: 'SUBTRACT',
        points: 250,
        reason: 'Corrección manual',
        performedBy,
      });

      expect(result).toMatchObject({ balanceBefore: 500, balanceAfter: 250 });
      // El movimiento de la respuesta va con signo
      expect(result.movement).toMatchObject({ points: -250, balanceAfter: 250, reason: 'Corrección manual' });
      // lot1 se consumió entero primero (vencía antes) y ya no es ACTIVE, así que lo busco
      // directo en el repo fake en vez de por findActiveLotsByCustomerId.
      const lot1 = repository.lots.get(1);
      const lot2 = repository.lots.get(2);
      expect(lot1?.getRemainingPoints()).toBe(0);
      expect(lot1?.getStatus()).toBe('CONSUMED');
      expect(lot2?.getRemainingPoints()).toBe(250); // 300 - 50 restantes
      expect(lot2?.getStatus()).toBe('ACTIVE');
    });

    it('SUBTRACT mayor que el saldo: 409 INSUFFICIENT_BALANCE (lanza el error de dominio)', async () => {
      seedTwoLots();

      await expect(
        service.ajustar({
          customerId: 101,
          direction: 'SUBTRACT',
          points: 501,
          reason: 'Corrección manual',
          performedBy,
        }),
      ).rejects.toThrow(InsufficientBalanceError);
    });

    it('SUBTRACT con saldo negativo: siempre rechaza, sin importar cuántos puntos pida', async () => {
      repository.seedBalance({ customerId: 101, balance: -50, debt: 50, lifetimePoints: 500 });

      await expect(
        service.ajustar({
          customerId: 101,
          direction: 'SUBTRACT',
          points: 1,
          reason: 'Corrección manual',
          performedBy,
        }),
      ).rejects.toThrow(InsufficientBalanceError);
    });
  });

  describe('resumen (CA-BASE.9)', () => {
    it('cliente sin ningún movimiento todavía: todo en 0, Bronce', async () => {
      const summary = await service.resumen(999);

      expect(summary).toEqual({
        customerId: 999,
        balance: 0,
        negativeBalance: false,
        lifetimePoints: 0,
        level: {
          current: 'BRONZE',
          next: 'SILVER',
          currentMinPoints: 0,
          nextMinPoints: 300,
          pointsToNext: 300,
          progressPercent: 0,
          benefit: null,
          nextBenefit: null,
        },
        nextExpirations: [],
      });
    });

    it('NIV-BEN: level trae el beneficio del nivel actual y el del siguiente (CA-NB.3)', async () => {
      repository.activeConfig = {
        pointsExpirationMonths: 12,
        silverMinPoints: 300,
        goldMinPoints: 800,
        bronzeBenefit: 'Café de bienvenida',
        silverBenefit: 'Postre gratis',
        goldBenefit: 'Mesa reservada',
      };
      repository.seedBalance({ customerId: 101, balance: 450, debt: 0, lifetimePoints: 450 });
      repository.seedBalance({ customerId: 102, balance: 900, debt: 0, lifetimePoints: 900 });
      repository.seedBalance({ customerId: 103, balance: 10, debt: 0, lifetimePoints: 10 });

      const silver = await service.resumen(101);
      const gold = await service.resumen(102);
      const bronze = await service.resumen(103);

      expect(silver.level).toMatchObject({ current: 'SILVER', benefit: 'Postre gratis', nextBenefit: 'Mesa reservada' });
      expect(gold.level).toMatchObject({ current: 'GOLD', benefit: 'Mesa reservada', nextBenefit: null });
      expect(bronze.level).toMatchObject({ current: 'BRONZE', benefit: 'Café de bienvenida', nextBenefit: 'Postre gratis' });
    });

    it('CA-NB.4: con beneficios cargados, el saldo y el progreso son los mismos', async () => {
      repository.seedBalance({ customerId: 101, balance: 450, debt: 0, lifetimePoints: 450 });
      const without = await service.resumen(101);

      repository.activeConfig = {
        pointsExpirationMonths: 12,
        silverMinPoints: 300,
        goldMinPoints: 800,
        bronzeBenefit: 'Café',
        silverBenefit: 'Postre gratis',
        goldBenefit: 'Mesa reservada',
      };
      const withTexts = await service.resumen(101);

      expect({ ...withTexts, level: { ...withTexts.level, benefit: null, nextBenefit: null } }).toEqual(without);
    });

    it('saldo negativo: negativeBalance true', async () => {
      repository.seedBalance({ customerId: 101, balance: -350, debt: 350, lifetimePoints: 1000 });

      const summary = await service.resumen(101);

      expect(summary.balance).toBe(-350);
      expect(summary.negativeBalance).toBe(true);
    });

    it('nextExpirations: como máximo 5, ordenados por vencimiento, solo con remaining > 0', async () => {
      repository.seedBalance({ customerId: 101, balance: 600, debt: 0, lifetimePoints: 600 });
      for (let i = 1; i <= 6; i++) {
        repository.seedLot({
          id: i,
          customerId: 101,
          consumptionId: null,
          initialPoints: 100,
          remainingPoints: 100,
          accreditedAt: new Date('2026-01-01T00:00:00.000Z'),
          expiresAt: new Date(`2026-0${i}-15T00:00:00.000Z`),
        });
      }

      const summary = await service.resumen(101);

      expect(summary.nextExpirations).toHaveLength(5);
      expect(summary.nextExpirations[0].expiresAt).toBe('2026-01-14'); // el que vence primero
    });
  });
  describe('vencerLotes (US-25)', () => {
    const now = new Date('2027-10-17T03:05:00.000Z');
    const accreditedAt = new Date('2026-10-16T18:40:00.000Z');
    const expired = new Date('2027-10-16T18:40:00.000Z');
    const notYet = new Date('2027-11-30T03:00:00.000Z');
    let audited: ExpiredLot[];
    const audit = async (lot: ExpiredLot) => {
      audited.push(lot);
    };

    beforeEach(() => {
      audited = [];
    });

    it('vencimiento parcial: vence entero lo que queda, EXPIRATION por −remaining, saldo y auditoría', async () => {
      repository.seedBalance({ customerId: 101, balance: 500, debt: 0, lifetimePoints: 800 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 500, remainingPoints: 200, accreditedAt, expiresAt: expired });
      repository.seedLot({ id: 2, customerId: 101, consumptionId: 150, initialPoints: 300, remainingPoints: 300, accreditedAt, expiresAt: notYet });

      const result = await service.vencerLotes(now, audit);

      expect(result).toEqual({ expiredLots: 1, expiredPoints: 200, failures: [] });
      const lot = repository.lots.get(1)!;
      expect(lot.getStatus()).toBe('EXPIRED');
      expect(lot.getRemainingPoints()).toBe(0);
      expect(lot.getExpiredAt()).toEqual(now);
      expect(repository.movements).toEqual([
        {
          customerId: 101,
          type: 'EXPIRATION',
          points: -200,
          balanceAfter: 300,
          consumptionId: null,
          lotId: 1,
          performedByAccountId: null,
          performedByName: 'Sistema',
        },
      ]);
      // CA-25.3: lifetimePoints (y el nivel) no cambian
      expect(repository.balances.get(101)).toEqual({ customerId: 101, balance: 300, debt: 0, lifetimePoints: 800 });
      expect(audited).toEqual([
        {
          lotId: 1,
          customer: { id: 101, firstName: 'Carolina', lastName: 'Fernández', documentType: 'DNI', documentNumber: '38456123' },
          points: 200,
          accreditedAt,
          balanceAfter: 300,
        },
      ]);
    });

    it('vencimiento total: el lote con todo su saldo', async () => {
      repository.seedBalance({ customerId: 101, balance: 500, debt: 0, lifetimePoints: 500 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 500, remainingPoints: 500, accreditedAt, expiresAt: expired });

      const result = await service.vencerLotes(now, audit);

      expect(result).toEqual({ expiredLots: 1, expiredPoints: 500, failures: [] });
      expect(repository.balances.get(101)?.balance).toBe(0);
      expect(repository.movements[0]).toMatchObject({ type: 'EXPIRATION', points: -500, balanceAfter: 0 });
    });

    it('un lote que no venció no se toca', async () => {
      repository.seedBalance({ customerId: 101, balance: 300, debt: 0, lifetimePoints: 300 });
      repository.seedLot({ id: 2, customerId: 101, consumptionId: 150, initialPoints: 300, remainingPoints: 300, accreditedAt, expiresAt: notYet });

      const result = await service.vencerLotes(now, audit);

      expect(result).toEqual({ expiredLots: 0, expiredPoints: 0, failures: [] });
      expect(repository.lots.get(2)!.getStatus()).toBe('ACTIVE');
      expect(repository.movements).toHaveLength(0);
      expect(audited).toHaveLength(0);
    });

    it('CA-25.4: si corre dos veces, el lote EXPIRED no se vuelve a procesar', async () => {
      repository.seedBalance({ customerId: 101, balance: 500, debt: 0, lifetimePoints: 500 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 500, remainingPoints: 500, accreditedAt, expiresAt: expired });

      await service.vencerLotes(now, audit);
      const second = await service.vencerLotes(now, audit);

      expect(second).toEqual({ expiredLots: 0, expiredPoints: 0, failures: [] });
      expect(repository.movements).toHaveLength(1);
      expect(audited).toHaveLength(1);
    });

    it('CA-25.4: un lote que otra instancia tiene bloqueado se saltea (SKIP LOCKED)', async () => {
      repository.seedBalance({ customerId: 101, balance: 500, debt: 0, lifetimePoints: 500 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 500, remainingPoints: 500, accreditedAt, expiresAt: expired });
      repository.lockedByOtherInstance.add(1);

      const result = await service.vencerLotes(now, audit);

      expect(result).toEqual({ expiredLots: 0, expiredPoints: 0, failures: [] });
      expect(repository.movements).toHaveLength(0);
    });

    it('los clientes dados de baja se excluyen (decisión de Melisa)', async () => {
      repository.seedBalance({ customerId: 101, balance: 500, debt: 0, lifetimePoints: 500 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 500, remainingPoints: 500, accreditedAt, expiresAt: expired });
      repository.inactiveCustomers.add(101);

      const result = await service.vencerLotes(now, audit);

      expect(result).toEqual({ expiredLots: 0, expiredPoints: 0, failures: [] });
      expect(repository.lots.get(1)!.getStatus()).toBe('ACTIVE');
    });

    it('CA-25.5: manda la fecha del lote (snapshot), aunque la vigencia vigente haya cambiado', async () => {
      repository.activeConfig = { pointsExpirationMonths: 24, silverMinPoints: 300, goldMinPoints: 800, bronzeBenefit: null, silverBenefit: null, goldBenefit: null };
      repository.seedBalance({ customerId: 101, balance: 500, debt: 0, lifetimePoints: 500 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 500, remainingPoints: 500, accreditedAt, expiresAt: expired });

      const result = await service.vencerLotes(now, audit);

      expect(result.expiredLots).toBe(1);
    });

    it('con deuda: el saldo baja y puede quedar negativo; la deuda no cambia', async () => {
      // balance = Σ remaining (200) − debt (50)
      repository.seedBalance({ customerId: 101, balance: 150, debt: 50, lifetimePoints: 700 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 500, remainingPoints: 200, accreditedAt, expiresAt: expired });

      await service.vencerLotes(now, audit);

      expect(repository.balances.get(101)).toEqual({ customerId: 101, balance: -50, debt: 50, lifetimePoints: 700 });
      expect(audited[0].balanceAfter).toBe(-50);
    });

    it('vence los lotes de varios clientes, cada uno con su saldo', async () => {
      repository.seedBalance({ customerId: 101, balance: 100, debt: 0, lifetimePoints: 100 });
      repository.seedBalance({ customerId: 102, balance: 40, debt: 0, lifetimePoints: 40 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 100, remainingPoints: 100, accreditedAt, expiresAt: expired });
      repository.seedLot({ id: 2, customerId: 102, consumptionId: 142, initialPoints: 40, remainingPoints: 40, accreditedAt, expiresAt: expired });

      const result = await service.vencerLotes(now, audit);

      expect(result).toEqual({ expiredLots: 2, expiredPoints: 140, failures: [] });
      expect(repository.balances.get(101)?.balance).toBe(0);
      expect(repository.balances.get(102)?.balance).toBe(0);
    });

    it('si falla un lote (ej. la auditoría), se informa y los demás siguen', async () => {
      repository.seedBalance({ customerId: 101, balance: 100, debt: 0, lifetimePoints: 100 });
      repository.seedBalance({ customerId: 102, balance: 40, debt: 0, lifetimePoints: 40 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 100, remainingPoints: 100, accreditedAt, expiresAt: expired });
      repository.seedLot({ id: 2, customerId: 102, consumptionId: 142, initialPoints: 40, remainingPoints: 40, accreditedAt, expiresAt: new Date('2027-10-16T19:00:00.000Z') });
      const failure = new Error('audit failed');

      const result = await service.vencerLotes(now, async (lot) => {
        if (lot.lotId === 1) throw failure;
      });

      expect(result.failures).toEqual([{ lotId: 1, error: failure }]);
      expect(result.expiredLots).toBe(1);
      expect(result.expiredPoints).toBe(40);
    });
  });

  describe('canjear (BASE-4, CA-B4.6)', () => {
    const accreditedAt = new Date('2026-01-10T15:00:00.000Z');

    // Dos lotes: 100 que vencen antes y 200 después (saldo 300)
    function seedTwoLots(customerId = 101) {
      repository.seedBalance({ customerId, balance: 300, debt: 0, lifetimePoints: 300 });
      repository.seedLot({ id: 1, customerId, consumptionId: 141, initialPoints: 100, remainingPoints: 100, accreditedAt, expiresAt: new Date('2027-01-10T15:00:00.000Z') });
      repository.seedLot({ id: 2, customerId, consumptionId: 142, initialPoints: 200, remainingPoints: 200, accreditedAt, expiresAt: new Date('2027-06-10T15:00:00.000Z') });
    }

    it('descuenta FIFO: el lote que vence antes queda CONSUMED con 0 y el otro ACTIVE con 150', async () => {
      seedTwoLots();

      const result = await service.canjear({ customerId: 101, points: 150, redemptionId: 7, performedBy });

      expect(result).toEqual({ balanceBefore: 300, balanceAfter: 150 });
      expect(repository.lots.get(1)?.getStatus()).toBe('CONSUMED');
      expect(repository.lots.get(1)?.getRemainingPoints()).toBe(0);
      expect(repository.lots.get(2)?.getStatus()).toBe('ACTIVE');
      expect(repository.lots.get(2)?.getRemainingPoints()).toBe(150);
    });

    it('inserta un movimiento REDEMPTION por −points con balanceAfter y redemptionId', async () => {
      seedTwoLots();

      await service.canjear({ customerId: 101, points: 150, redemptionId: 7, performedBy });

      expect(repository.movements).toEqual([
        {
          customerId: 101,
          type: 'REDEMPTION',
          points: -150,
          balanceAfter: 150,
          consumptionId: null,
          lotId: null,
          redemptionId: 7,
          performedByAccountId: 12,
          performedByName: 'Ana Pereyra',
        },
      ]);
    });

    it('no cambia lifetimePoints ni la deuda (canjear no baja el nivel)', async () => {
      seedTwoLots();

      await service.canjear({ customerId: 101, points: 150, redemptionId: 7, performedBy });

      expect(await repository.findBalance(101)).toEqual({
        customerId: 101,
        balance: 150,
        debt: 0,
        lifetimePoints: 300,
      });
    });

    it('con todo el saldo: deja el saldo en 0', async () => {
      seedTwoLots();

      const result = await service.canjear({ customerId: 101, points: 300, redemptionId: 7, performedBy });

      expect(result).toEqual({ balanceBefore: 300, balanceAfter: 0 });
      expect(await repository.findActiveLotsByCustomerId(101)).toEqual([]);
    });

    it('balance < points: INSUFFICIENT_BALANCE y no toca nada', async () => {
      seedTwoLots();

      await expect(
        service.canjear({ customerId: 101, points: 301, redemptionId: 7, performedBy }),
      ).rejects.toBeInstanceOf(InsufficientBalanceError);
      expect(repository.movements).toEqual([]);
      expect(repository.lots.get(1)?.getRemainingPoints()).toBe(100);
      expect(repository.lots.get(2)?.getRemainingPoints()).toBe(200);
      expect((await repository.findBalance(101))?.balance).toBe(300);
    });

    it('saldo negativo (deuda): INSUFFICIENT_BALANCE y no toca nada', async () => {
      repository.seedBalance({ customerId: 101, balance: -50, debt: 50, lifetimePoints: 400 });

      await expect(
        service.canjear({ customerId: 101, points: 10, redemptionId: 7, performedBy }),
      ).rejects.toBeInstanceOf(InsufficientBalanceError);
      expect(repository.movements).toEqual([]);
      expect((await repository.findBalance(101))?.balance).toBe(-50);
    });

    it('con deuda pero saldo suficiente: canjea (solo mira el saldo, decisión de Deni)', async () => {
      // Lote de 300 y deuda 100: balance = 300 − 100 = 200
      repository.seedBalance({ customerId: 101, balance: 200, debt: 100, lifetimePoints: 500 });
      repository.seedLot({ id: 1, customerId: 101, consumptionId: 141, initialPoints: 300, remainingPoints: 300, accreditedAt, expiresAt: new Date('2027-01-10T15:00:00.000Z') });

      const result = await service.canjear({ customerId: 101, points: 200, redemptionId: 7, performedBy });

      expect(result).toEqual({ balanceBefore: 200, balanceAfter: 0 });
      // Invariante balance = Σ remaining − debt: 100 − 100 = 0
      expect(repository.lots.get(1)?.getRemainingPoints()).toBe(100);
      expect(await repository.findBalance(101)).toEqual({ customerId: 101, balance: 0, debt: 100, lifetimePoints: 500 });
    });

    it('cliente sin fila de puntos: saldo 0, INSUFFICIENT_BALANCE', async () => {
      await expect(
        service.canjear({ customerId: 999, points: 1, redemptionId: 7, performedBy }),
      ).rejects.toBeInstanceOf(InsufficientBalanceError);
    });

    it.each([0, -10, 1.5])('points = %p: error (siempre positivo y entero)', async (points) => {
      seedTwoLots();

      await expect(
        service.canjear({ customerId: 101, points, redemptionId: 7, performedBy }),
      ).rejects.toThrow('Redemption points must be a positive integer');
      expect(repository.movements).toEqual([]);
    });
  });
});
