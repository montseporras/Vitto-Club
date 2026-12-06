import type { Reward } from './reward.js';

// LANDING (decisión de Denise, 05/12): la landing de La Vitto muestra como ejemplo las últimas
// recompensas creadas que se pueden canjear hoy. No está en el contrato.

export const PUBLIC_REWARDS_LIMIT = 6;

// Recibe las disponibles (ACTIVE, sin vencer y con stock) y devuelve las más nuevas primero, como
// máximo PUBLIC_REWARDS_LIMIT. Desempata por id, como el listado del Administrador.
export function newestPublicRewards(available: Reward[]): Reward[] {
  return [...available]
    .sort((a, b) => b.getCreatedAt().getTime() - a.getCreatedAt().getTime() || b.getId() - a.getId())
    .slice(0, PUBLIC_REWARDS_LIMIT);
}
