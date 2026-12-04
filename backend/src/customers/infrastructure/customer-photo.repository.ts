import { Injectable } from '@nestjs/common';
import { PrismaTransactionRunner } from '../../prisma/prisma-transaction-runner.js';
import { CustomerPhotoRepository } from '../domain/port/customer-photo.repository.js';

@Injectable()
export class CustomerPhotoPrismaRepository implements CustomerPhotoRepository {
  constructor(private readonly transactionRunner: PrismaTransactionRunner) {}

  private get prisma() {
    return this.transactionRunner.client;
  }

  async findPublicId(customerId: number): Promise<string | null> {
    const record = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: { photoPublicId: true },
    });
    return record?.photoPublicId ?? null;
  }

  async replacePublicId(customerId: number, publicId: string | null): Promise<string | null> {
    const rows = await this.prisma.$queryRaw<{ photo_public_id: string | null }[]>`
      SELECT photo_public_id FROM customers WHERE id = ${customerId} FOR UPDATE
    `;
    await this.prisma.customer.update({ where: { id: customerId }, data: { photoPublicId: publicId } });
    return rows[0]?.photo_public_id ?? null;
  }
}
