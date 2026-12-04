import { Reward } from '../reward.js';
import type { NewReward } from '../new-reward.js';
import type { RewardEditableState } from '../reward-edit.js';
import type { RewardStatusState } from '../reward-status-change.js';

// US-34 (§3.2.1): el filtro "Estado" del listado. DELETED no se puede pedir.
export const LISTABLE_REWARD_STATUSES = ['ACTIVE', 'DISABLED', 'INACTIVE'] as const;
export type ListableRewardStatus = (typeof LISTABLE_REWARD_STATUSES)[number];

// S5-45: el filtro "Orden" del listado, por fecha de alta. Más recientes es el valor por defecto.
export const REWARD_LIST_ORDERS = ['RECENT', 'OLDEST'] as const;
export type RewardListOrder = (typeof REWARD_LIST_ORDERS)[number];

export type RewardListFilters = {
  // Parte del nombre, sin distinguir mayúsculas ni tildes
  q?: string;
  status?: ListableRewardStatus;
  order: RewardListOrder;
  page: number;
  limit: number;
};

// US-34: lo que se guarda de la foto en la base (la imagen vive en Cloudinary)
export type RewardPhoto = { publicId: string; url: string };

// Cada recompensa con sus canjes CONFIRMED vigentes en este momento (§3.1, confirmedCount)
export type RewardListItem = { reward: Reward; confirmedCount: number };

export type RewardListResult = { items: RewardListItem[]; total: number };

// BASE-4: puerto del repositorio de recompensas. Cada historia agrega lo que necesita (listado,
// crear, bloquear con FOR UPDATE, descontar stock...).
export abstract class RewardRepository {
  // null si no existe
  abstract findById(id: number): Promise<Reward | null>;

  // US-35: null si no existe o está DELETED (para el Administrador, una dada de baja no existe)
  abstract findNotDeletedById(id: number): Promise<Reward | null>;

  // US-35: igual que findNotDeletedById, pero bloquea la fila (FOR UPDATE) hasta el final de la
  // transacción, para que nadie confirme un canje entre el conteo de confirmados y el guardado
  abstract lockNotDeletedForUpdate(id: number): Promise<Reward | null>;

  // US-34: si hay una recompensa que no está DELETED con ese nombre, sin distinguir mayúsculas
  // ni espacios de los extremos (la misma regla que el índice rewards_active_name_key).
  // US-35: `exceptId` deja afuera a la que se está editando.
  abstract existsNotDeletedWithName(name: string, exceptId?: number): Promise<boolean>;

  // US-35: canjes CONFIRMED de la recompensa que todavía no vencieron (confirmedCount)
  abstract countConfirmed(rewardId: number, now: Date): Promise<number>;

  // US-35: guarda los datos editados y el estado que resultó; actualiza updatedAt
  abstract update(id: number, state: RewardEditableState): Promise<Reward>;

  // US-34 (§3.5.2): guarda la foto (o la quita con null); actualiza updatedAt
  abstract updatePhoto(id: number, photo: RewardPhoto | null): Promise<Reward>;

  // US-36: cambia solo el estado y el motivo; actualiza updatedAt
  abstract updateStatus(id: number, state: RewardStatusState): Promise<Reward>;

  // US-38: la da de baja (DELETED, sin motivo, con deletedAt). Libera el nombre (índice parcial)
  abstract markDeleted(id: number, deletedAt: Date): Promise<Reward>;

  // US-39: las que puede ver el Cliente (ACTIVE y DISABLED), sin orden: lo decide el dominio
  abstract findForCatalog(): Promise<Reward[]>;

  // US-34: la guarda en ACTIVE
  abstract create(reward: NewReward): Promise<Reward>;

  // US-34 (§3.2.1): nunca devuelve DELETED. Orden por fecha de alta (S5-45). `now` decide qué canjes
  // CONFIRMED siguen vigentes.
  abstract list(filters: RewardListFilters, now: Date): Promise<RewardListResult>;

  // US-40 (GET /recompensas/disponibles): las ACTIVE por puntos ascendentes (desempate por id).
  // La disponibilidad (stock y fecha) la mantiene al día US-37 (status), así que no se filtra de
  // nuevo acá.
  abstract findActive(): Promise<Reward[]>;

  // US-37, proceso diario (§3.4): ids de las ACTIVE con expires_at < hoy (YYYY-MM-DD, Argentina).
  // Sin bloqueo: cada una se bloquea después, en su propia transacción.
  abstract findExpiredCandidateIds(hoyArgentina: string): Promise<number[]>;

  // US-37: FOR UPDATE SKIP LOCKED. null si otra operación la tiene tomada (se saltea) o no existe.
  abstract lockForUpdateSkipLocked(id: number): Promise<Reward | null>;

  // US-37: guarda status y disabled_reason
  abstract saveAvailability(reward: Reward): Promise<void>;

  // US-42 (§3.9.1, orden de bloqueos: recompensa → canje → customer_points). FOR UPDATE que
  // espera (no SKIP LOCKED: un uso no se saltea una recompensa tomada, espera). null si no existe.
  abstract lockForUpdate(id: number): Promise<Reward | null>;

  // US-42: guarda stock y usedCount (el cambio de status/disabledReason lo guarda
  // saveAvailability, desde RewardsAvailabilityService.reevaluarDisponibilidad)
  abstract saveUsage(reward: Reward): Promise<void>;
}
