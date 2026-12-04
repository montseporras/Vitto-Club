// PROMO-CATALOGO: validación del modal "Crear promoción" / "Editar promoción", con los mismos mensajes y largos que el
// backend. Se recorta antes de validar: un texto solo con espacios cuenta como vacío.
import { z } from 'zod'

export const MAX_TITLE_LENGTH = 60
export const MAX_DESCRIPTION_LENGTH = 300
export const MAX_SCHEDULE_LENGTH = 80

export const promotionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'El título es obligatorio.')
    .max(MAX_TITLE_LENGTH, `El título no puede superar los ${MAX_TITLE_LENGTH} caracteres.`),
  description: z
    .string()
    .trim()
    .min(1, 'La descripción es obligatoria.')
    .max(MAX_DESCRIPTION_LENGTH, `La descripción no puede superar los ${MAX_DESCRIPTION_LENGTH} caracteres.`),
  // Opcional: vacío = no se muestra
  schedule: z
    .string()
    .trim()
    .max(MAX_SCHEDULE_LENGTH, `Los días y horarios no pueden superar los ${MAX_SCHEDULE_LENGTH} caracteres.`),
})

export type PromotionFormValues = z.infer<typeof promotionSchema>
