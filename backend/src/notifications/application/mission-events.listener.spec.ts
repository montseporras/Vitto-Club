import { Logger } from '@nestjs/common';
import type { MissionCompletedEvent } from '../../shared/events/domain-events.js';
import { BackgroundTasks } from './background-tasks.js';
import { MissionEventsListener } from './mission-events.listener.js';
import type { NotificationsService } from './notifications.service.js';

const EVENT: MissionCompletedEvent = {
  customerMissionId: 77,
  missionId: 5,
  customerId: 42,
  missionName: 'Vení 2 veces',
  rewardPoints: 50,
  period: '2026-12',
};

// US-50 (CA-50.1 a CA-50.3): el correo MISSION al completarse una misión
describe('MissionEventsListener', () => {
  let enviar: jest.Mock;
  let background: BackgroundTasks;
  let listener: MissionEventsListener;

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    enviar = jest.fn().mockResolvedValue(null);
    background = new BackgroundTasks();
    listener = new MissionEventsListener({ enviar } as unknown as NotificationsService, background);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('CA-50.1: manda MISSION al cliente, con {mision} y por el motivo "mission:{id de customer_missions}"', async () => {
    listener.onMissionCompleted(EVENT);
    await background.idle();

    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar).toHaveBeenCalledWith({
      type: 'MISSION',
      customerId: 42,
      reason: 'mission:77',
      variables: { mision: 'Vení 2 veces' },
    });
  });

  it('CA-50.3: dos misiones distintas del mismo cliente tienen motivos distintos', async () => {
    listener.onMissionCompleted(EVENT);
    listener.onMissionCompleted({ ...EVENT, customerMissionId: 78, missionName: 'Gastá $ 1.000' });
    await background.idle();

    expect(enviar.mock.calls.map(([input]) => input.reason)).toEqual(['mission:77', 'mission:78']);
  });

  it('responde enseguida: no espera a que termine el envío', () => {
    enviar.mockReturnValue(new Promise(() => undefined));

    expect(() => listener.onMissionCompleted(EVENT)).not.toThrow();
  });

  it('CA-50.2: si el envío falla, no lanza (el error queda en el log) y el consumo no se toca', async () => {
    enviar.mockRejectedValue(new Error('plantilla que falta'));

    expect(() => listener.onMissionCompleted(EVENT)).not.toThrow();
    await expect(background.idle()).resolves.toBeUndefined();
    expect(Logger.prototype.error).toHaveBeenCalled();
  });
});
