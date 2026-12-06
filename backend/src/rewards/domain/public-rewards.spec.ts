import { newestPublicRewards, PUBLIC_REWARDS_LIMIT } from './public-rewards.js';
import { Reward, type RewardProps } from './reward.js';

const reward = (id: number, createdAt: string, overrides: Partial<RewardProps> = {}) =>
  Reward.reconstruct({
    id,
    name: `Recompensa ${id}`,
    description: null,
    points: 100,
    stock: null,
    expiresAt: null,
    status: 'ACTIVE',
    disabledReason: null,
    usedCount: 0,
    createdAt: new Date(createdAt),
    updatedAt: new Date(createdAt),
    deletedAt: null,
    ...overrides,
  });

const ids = (rewards: Reward[]) => rewards.map((r) => r.getId());

describe('recompensas de la landing (decisión de Denise)', () => {
  it('ordena de la más nueva a la más vieja', () => {
    const result = newestPublicRewards([
      reward(1, '2026-10-01T12:00:00.000Z'),
      reward(2, '2026-12-01T12:00:00.000Z'),
      reward(3, '2026-11-01T12:00:00.000Z'),
    ]);
    expect(ids(result)).toEqual([2, 3, 1]);
  });

  it('si se crearon en el mismo momento, primero la de id mayor', () => {
    const result = newestPublicRewards([reward(4, '2026-10-01T12:00:00.000Z'), reward(9, '2026-10-01T12:00:00.000Z')]);
    expect(ids(result)).toEqual([9, 4]);
  });

  it(`devuelve como máximo ${PUBLIC_REWARDS_LIMIT}`, () => {
    const many = Array.from({ length: 9 }, (_, i) => reward(i + 1, `2026-10-0${i + 1}T12:00:00.000Z`));
    expect(ids(newestPublicRewards(many))).toEqual([9, 8, 7, 6, 5, 4]);
  });

  it('con una sola, devuelve esa sola; sin ninguna, una lista vacía', () => {
    expect(ids(newestPublicRewards([reward(1, '2026-10-01T12:00:00.000Z')]))).toEqual([1]);
    expect(newestPublicRewards([])).toEqual([]);
  });

  it('no cambia el arreglo que recibe', () => {
    const input = [reward(1, '2026-10-01T12:00:00.000Z'), reward(2, '2026-11-01T12:00:00.000Z')];
    newestPublicRewards(input);
    expect(ids(input)).toEqual([1, 2]);
  });
});
