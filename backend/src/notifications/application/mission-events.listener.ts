import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { MISSION_COMPLETED, type MissionCompletedEvent } from '../../shared/events/domain-events.js';
import { BackgroundTasks } from './background-tasks.js';
import { NotificationsService } from './notifications.service.js';

// US-50 (contrato S5 §3.8): al completarse una misión se manda el correo MISSION con {mision}. `missions` publica
// `mission.completed` DESPUÉS del commit del consumo (MissionsProgressService.publicarCompletadas), así que un correo
// nunca deshace un consumo (§3.8.3, CA-50.2). El envío sigue en segundo plano para que POST /consumos no espere a
// Resend; si algo falla (un error de programación o el proveedor), queda en el log y el consumo ya está guardado.
// Una vez por misión del mes por cliente (CA-50.3): el motivo es el id de customer_missions, que es de un solo mes, y
// `enviar` no repite el mismo tipo al mismo cliente por el mismo motivo. Solo la completa un consumo, nunca el reclamo.
@Injectable()
export class MissionEventsListener {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly background: BackgroundTasks,
  ) {}

  @OnEvent(MISSION_COMPLETED)
  onMissionCompleted(event: MissionCompletedEvent): void {
    this.background.run(async () => {
      await this.notifications.enviar({
        type: 'MISSION',
        customerId: event.customerId,
        reason: `mission:${event.customerMissionId}`,
        variables: { mision: event.missionName },
      });
    });
  }
}
