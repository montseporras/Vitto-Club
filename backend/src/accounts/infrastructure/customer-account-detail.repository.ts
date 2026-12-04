import { Injectable } from '@nestjs/common';
import { PrismaTransactionRunner } from '../../prisma/prisma-transaction-runner.js';
import { CustomerAccountDetailRepository } from '../domain/port/customer-account-detail.repository.js';
import type { CustomerAccountDetail } from '../domain/port/customer-account-detail.repository.js';

@Injectable()
export class CustomerAccountDetailPrismaRepository implements CustomerAccountDetailRepository {
  constructor(private readonly transactionRunner: PrismaTransactionRunner) {}

  async findByCustomerId(customerId: number): Promise<CustomerAccountDetail | null> {
    // customerId es único en accounts: un cliente tiene como mucho una cuenta
    const record = await this.transactionRunner.client.account.findUnique({
      where: { customerId },
      select: { id: true, email: true, isActive: true, mustChangePassword: true, createdAt: true },
    });
    if (!record) return null;

    return {
      accountId: record.id,
      email: record.email,
      active: record.isActive,
      mustChangePassword: record.mustChangePassword,
      createdAt: record.createdAt,
    };
  }
}
