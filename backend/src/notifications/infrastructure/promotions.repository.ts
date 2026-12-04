// PROMO-CATALOGO: implementación de Prisma de PromotionRepository. Usa el client de PrismaTransactionRunner para
// participar de la transacción ambiente, igual que el resto de los repositorios.
import { Injectable } from '@nestjs/common';
import { PrismaTransactionRunner } from '../../prisma/prisma-transaction-runner.js';
import { PromotionRepository } from '../domain/port/promotion.repository.js';
import type {
  PromotionFields,
  PromotionPhotoKind,
  PromotionRecord,
  PromotionStatus,
} from '../domain/promotion-catalog.js';

type PromotionRow = PromotionRecord & { deletedAt: Date | null };

const toRecord = ({ deletedAt: _deletedAt, ...row }: PromotionRow): PromotionRecord => row;

@Injectable()
export class PromotionsPrismaRepository implements PromotionRepository {
  constructor(private readonly transactionRunner: PrismaTransactionRunner) {}

  private get prisma() {
    return this.transactionRunner.client;
  }

  async findAll(status?: PromotionStatus): Promise<PromotionRecord[]> {
    const rows = await this.prisma.promotion.findMany({
      where: { deletedAt: null, ...(status ? { status } : {}) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toRecord);
  }

  async findById(id: number): Promise<PromotionRecord | null> {
    const row = await this.prisma.promotion.findFirst({ where: { id, deletedAt: null } });
    return row ? toRecord(row) : null;
  }

  async lockById(id: number): Promise<PromotionRecord | null> {
    const locked = await this.prisma.$queryRaw<{ id: number }[]>`
      SELECT id FROM promotions WHERE id = ${id} AND deleted_at IS NULL FOR UPDATE
    `;
    if (locked.length === 0) return null;
    return await this.findById(id);
  }

  async create(fields: PromotionFields): Promise<PromotionRecord> {
    return toRecord(await this.prisma.promotion.create({ data: fields }));
  }

  async update(id: number, fields: PromotionFields): Promise<PromotionRecord> {
    return toRecord(await this.prisma.promotion.update({ where: { id }, data: fields }));
  }

  async updateStatus(id: number, status: PromotionStatus): Promise<PromotionRecord> {
    return toRecord(await this.prisma.promotion.update({ where: { id }, data: { status } }));
  }

  async updatePhoto(
    id: number,
    kind: PromotionPhotoKind,
    photo: { publicId: string; url: string } | null,
  ): Promise<PromotionRecord> {
    const publicId = photo?.publicId ?? null;
    const url = photo?.url ?? null;
    const data =
      kind === 'HORIZONTAL'
        ? { horizontalPhotoPublicId: publicId, horizontalPhotoUrl: url }
        : { verticalPhotoPublicId: publicId, verticalPhotoUrl: url };
    return toRecord(await this.prisma.promotion.update({ where: { id }, data }));
  }

  async markDeleted(id: number, at: Date): Promise<void> {
    await this.prisma.promotion.update({
      where: { id },
      data: {
        deletedAt: at,
        horizontalPhotoPublicId: null,
        horizontalPhotoUrl: null,
        verticalPhotoPublicId: null,
        verticalPhotoUrl: null,
      },
    });
  }
}
