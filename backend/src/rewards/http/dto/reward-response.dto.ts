import { daysToExpire } from '../../domain/new-reward.js';
import type { Reward, RewardDisabledReason, RewardStatus } from '../../domain/reward.js';

// Tipo Reward de §3.1, tal como lo recibe el Administrador (con confirmedCount)
export type RewardResponse = {
  id: number;
  name: string;
  description: string | null;
  points: number;
  stock: number | null;
  expiresAt: string | null;
  daysToExpire: number | null;
  status: RewardStatus;
  disabledReason: RewardDisabledReason | null;
  // US-34 (S5 §3.5.2): la secure_url de Cloudinary, o null si no tiene foto
  photoUrl: string | null;
  usedCount: number;
  confirmedCount: number;
  updatedAt: string;
};

// GET /recompensas/disponibles (§3.5.2): Reward[] sin confirmedCount, que es solo del Administrador
// (§3.1) y este endpoint también lo usa el Cajero.
export type AvailableRewardResponse = Omit<RewardResponse, 'confirmedCount'>;

// GET /recompensas/publicas (landing, decisión de Denise): solo lo que se muestra a cualquiera, sin
// datos internos (stock, canjes, estado).
export type PublicRewardResponse = Pick<RewardResponse, 'id' | 'name' | 'description' | 'points' | 'photoUrl'>;

export class RewardResponseDto {
  static publicFromDomain(reward: Reward): PublicRewardResponse {
    return {
      id: reward.getId(),
      name: reward.getName(),
      description: reward.getDescription(),
      points: reward.getPoints(),
      photoUrl: reward.getPhotoUrl(),
    };
  }

  // `hoyArgentina` en YYYY-MM-DD, para daysToExpire
  static fromDomain(reward: Reward, confirmedCount: number, hoyArgentina: string): RewardResponse {
    return { ...RewardResponseDto.availableFromDomain(reward, hoyArgentina), confirmedCount };
  }

  static availableFromDomain(reward: Reward, hoyArgentina: string): AvailableRewardResponse {
    return {
      id: reward.getId(),
      name: reward.getName(),
      description: reward.getDescription(),
      points: reward.getPoints(),
      stock: reward.getStock(),
      expiresAt: reward.getExpiresAt(),
      daysToExpire: daysToExpire(reward.getExpiresAt(), hoyArgentina),
      status: reward.getStatus(),
      disabledReason: reward.getDisabledReason(),
      photoUrl: reward.getPhotoUrl(),
      usedCount: reward.getUsedCount(),
      updatedAt: reward.getUpdatedAt().toISOString(),
    };
  }
}
