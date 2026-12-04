import { Module } from '@nestjs/common';
import { CustomersController } from './http/customers.controller.js';
import { CustomerPhotoController } from './http/customer-photo.controller.js';
import { CustomerPhotoService } from './application/customer-photo.service.js';
import { CustomerPhotoRepository } from './domain/port/customer-photo.repository.js';
import { CustomerPhotoPrismaRepository } from './infrastructure/customer-photo.repository.js';
import { ImagesModule } from '../images/images.module.js';
import { CustomersService } from './application/customers.service.js';
import { CustomerRepository } from './domain/port/customer.repository.js';
import { CustomerPrismaRepository } from './infrastructure/customers.repository.js';
import { EmployeesModule } from '../employees/employees.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { TransactionRunner } from './domain/port/transaction-runner.js';
import { PrismaTransactionRunner } from '../prisma/prisma-transaction-runner.js';
import { PointsModule } from '../points/points.module.js';
import { CustomerPointsService } from './application/customer-points.service.js';
import { CustomerPointsAdjustmentService } from './application/customer-points-adjustment.service.js';

// Sin forwardRef: EmployeesModule ya no importa CustomersModule (Customers -> Employees es
// la única dirección, ver CustomersService). Import plano.
@Module({
  // PointsModule: puntos y nivel de la ficha (US-19/US-46) y ajuste de puntos (US-24).
  // points no importa customers, así que no hay ciclo.
  // ImagesModule: la foto de perfil (FOTO-PERFIL)
  imports: [EmployeesModule, AuditModule, PointsModule, ImagesModule],
  controllers: [CustomersController, CustomerPhotoController],
  providers: [
    CustomersService,
    CustomerPointsService,
    CustomerPointsAdjustmentService,
    CustomerPhotoService,
    { provide: CustomerPhotoRepository, useClass: CustomerPhotoPrismaRepository },
    // Vincular la abstracción (puerto) con la implementación en memoria (adaptador)
    {
      provide: CustomerRepository,
      useClass: CustomerPrismaRepository,
    },
    // Puerto de transacción ambiente ligado a la implementación real (PrismaModule es @Global())
    {
      provide: TransactionRunner,
      useExisting: PrismaTransactionRunner,
    },
  ],
  exports: [CustomersService],
})
export class CustomersModule {}
