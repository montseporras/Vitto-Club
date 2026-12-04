// PROMO-CATALOGO: reglas puras de las promociones del local (las que ve el Cliente y de las que sale cada correo de
// promoción). Son solo informativas: nunca cambian los puntos.

export const PROMOTION_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type PromotionStatus = (typeof PROMOTION_STATUSES)[number];

// Las dos fotos: la horizontal se ve en el carrusel del Inicio y la vertical en el detalle
export const PROMOTION_PHOTO_KINDS = ['HORIZONTAL', 'VERTICAL'] as const;
export type PromotionPhotoKind = (typeof PROMOTION_PHOTO_KINDS)[number];

// Largos máximos (los mismos que las columnas de la tabla promotions)
export const MAX_TITLE_LENGTH = 60;
export const MAX_DESCRIPTION_LENGTH = 300;
export const MAX_SCHEDULE_LENGTH = 80;

// Mensajes de error (decisiones tomadas a pedido de Denise, 04/12/2026)
export const TITLE_REQUIRED = 'El título es obligatorio.';
export const TITLE_TOO_LONG = `El título no puede superar los ${MAX_TITLE_LENGTH} caracteres.`;
export const DESCRIPTION_REQUIRED = 'La descripción es obligatoria.';
export const DESCRIPTION_TOO_LONG = `La descripción no puede superar los ${MAX_DESCRIPTION_LENGTH} caracteres.`;
export const SCHEDULE_TOO_LONG = `Los días y horarios no pueden superar los ${MAX_SCHEDULE_LENGTH} caracteres.`;
export const PROMOTION_NOT_FOUND = 'No existe la promoción.';
export const PROMOTION_WITHOUT_PHOTO = 'La promoción no tiene esa foto.';
export const PROMOTION_ALREADY_ACTIVE = 'La promoción ya está activa.';
export const PROMOTION_ALREADY_INACTIVE = 'La promoción ya está inactiva.';
export const PROMOTION_NOT_ACTIVE_MESSAGE = 'La promoción está inactiva: activala para enviarla.';
export const PROMOTION_ID_REQUIRED = 'Elegí la promoción que querés enviar.';

// Códigos de error
export const PROMOTION_INVALID_STATUS = 'PROMOTION_INVALID_STATUS';
export const PROMOTION_NOT_ACTIVE = 'PROMOTION_NOT_ACTIVE';

// Una promoción tal como está guardada
export type PromotionRecord = {
  id: number;
  title: string;
  description: string;
  schedule: string | null;
  status: PromotionStatus;
  horizontalPhotoPublicId: string | null;
  horizontalPhotoUrl: string | null;
  verticalPhotoPublicId: string | null;
  verticalPhotoUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// Los textos que carga el Administrador, ya recortados
export type PromotionFields = {
  title: string;
  description: string;
  schedule: string | null;
};

// Recorta los textos. "Días y horarios" vacío o solo con espacios = no se muestra (null)
export function normalizePromotionFields(input: {
  title: string;
  description: string;
  schedule?: string | null;
}): PromotionFields {
  const schedule = input.schedule?.trim() ?? '';
  return {
    title: input.title.trim(),
    description: input.description.trim(),
    schedule: schedule === '' ? null : schedule,
  };
}

// Activar solo desde Inactiva e inactivar solo desde Activa. Devuelve el mensaje del 409, o null si se puede
export function statusChangeError(current: PromotionStatus, next: PromotionStatus): string | null {
  if (current === next) return next === 'ACTIVE' ? PROMOTION_ALREADY_ACTIVE : PROMOTION_ALREADY_INACTIVE;
  return null;
}

// Las columnas de cada foto
export function photoOf(
  promotion: PromotionRecord,
  kind: PromotionPhotoKind,
): { publicId: string | null; url: string | null } {
  return kind === 'HORIZONTAL'
    ? { publicId: promotion.horizontalPhotoPublicId, url: promotion.horizontalPhotoUrl }
    : { publicId: promotion.verticalPhotoPublicId, url: promotion.verticalPhotoUrl };
}
