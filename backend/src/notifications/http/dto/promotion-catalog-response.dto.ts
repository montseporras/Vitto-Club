// PROMO-CATALOGO: cómo viaja una promoción. El Administrador ve todo; el Cliente, solo lo que se muestra en la app.
import type { PromotionRecord } from '../../domain/promotion-catalog.js';

export function toPromotionDto(promotion: PromotionRecord) {
  return {
    id: promotion.id,
    title: promotion.title,
    description: promotion.description,
    schedule: promotion.schedule,
    status: promotion.status,
    horizontalPhotoUrl: promotion.horizontalPhotoUrl,
    verticalPhotoUrl: promotion.verticalPhotoUrl,
    createdAt: promotion.createdAt,
    updatedAt: promotion.updatedAt,
  };
}

export function toCustomerPromotionDto(promotion: PromotionRecord) {
  return {
    id: promotion.id,
    title: promotion.title,
    description: promotion.description,
    schedule: promotion.schedule,
    horizontalPhotoUrl: promotion.horizontalPhotoUrl,
    verticalPhotoUrl: promotion.verticalPhotoUrl,
  };
}
