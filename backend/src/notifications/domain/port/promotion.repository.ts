// PROMO-CATALOGO: acceso a la tabla promotions. Las dadas de baja (deleted_at) no se ven en ningún método.
import type {
  PromotionFields,
  PromotionPhotoKind,
  PromotionRecord,
  PromotionStatus,
} from '../promotion-catalog.js';

export abstract class PromotionRepository {
  // Las que no están dadas de baja, la más nueva primero. Con status, solo las de ese estado
  abstract findAll(status?: PromotionStatus): Promise<PromotionRecord[]>;

  abstract findById(id: number): Promise<PromotionRecord | null>;

  // Toma la fila con FOR UPDATE (cambios de estado, fotos y baja no se pisan). null si no existe o está dada de baja
  abstract lockById(id: number): Promise<PromotionRecord | null>;

  abstract create(fields: PromotionFields): Promise<PromotionRecord>;

  abstract update(id: number, fields: PromotionFields): Promise<PromotionRecord>;

  abstract updateStatus(id: number, status: PromotionStatus): Promise<PromotionRecord>;

  // photo null = se quita
  abstract updatePhoto(
    id: number,
    kind: PromotionPhotoKind,
    photo: { publicId: string; url: string } | null,
  ): Promise<PromotionRecord>;

  // Baja lógica: deja deleted_at y saca las fotos (se borran de Cloudinary después del commit)
  abstract markDeleted(id: number, at: Date): Promise<void>;
}
