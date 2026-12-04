// Tipos del envío de promociones (US-15), idénticos al contrato S5 (§2.6.1 y §3.7), y del catálogo de promociones del
// local (PROMO-CATALOGO).
import type { Level } from '@/domain/levels'

// §2.6.1
export type PromotionSendStatus = 'SCHEDULED' | 'SENT' | 'CANCELLED'

// §3.7.1
export type PromotionSend = {
  id: number
  subject: string
  body: string
  // null = todos los clientes activos
  level: Level | null
  // ISO UTC; null = se envió en el momento
  scheduledAt: string | null
  status: PromotionSendStatus
  // En los SCHEDULED, la cuenta al momento de la consulta; al salir, la real
  recipients: number
  sentAt: string | null
  createdBy: { id: number; firstName: string; lastName: string }
  createdAt: string
  // PROMO-CATALOGO: la promoción de la que salió (null en los envíos anteriores al catálogo)
  promotionId: number | null
}

// §3.7.2
export type PromotionRecipients = { count: number }

// §3.7.3: scheduledAt null = ahora
export type SendPromotionDto = {
  // PROMO-CATALOGO: todo envío sale de una promoción creada
  promotionId: number
  subject: string
  body: string
  level: Level | null
  scheduledAt: string | null
}

// §3.7.3: "ahora" → 202 { id, queued }; programado → 201 PromotionSend
export type SendPromotionResult =
  | { kind: 'now'; id: number; queued: number }
  | { kind: 'scheduled'; send: PromotionSend }

// PROMO-CATALOGO: una promoción del local. Las activas las ve el Cliente (horizontal en el carrusel, vertical en el detalle)
export type PromotionStatus = 'ACTIVE' | 'INACTIVE'

export type Promotion = {
  id: number
  title: string
  description: string
  // Días y horarios; null = no se muestra
  schedule: string | null
  status: PromotionStatus
  horizontalPhotoUrl: string | null
  verticalPhotoUrl: string | null
  createdAt: string
  updatedAt: string
}

// POST /promociones y PUT /promociones/:id
export type PromotionBody = {
  title: string
  description: string
  schedule: string | null
}

export type PromotionPhotoKind = 'horizontal' | 'vertical'
