// Simula el backend del envío de promociones (US-15, contrato S5 §3.7) y del catálogo de promociones del local// (PROMO-CATALOGO) para probar las pantallas sin levantar la API: destinatarios, enviar ahora (202) o programar (201)// desde una promoción activa, la lista de programados y cancelar; el ABM de promociones con sus dos fotos; y las activas// que ve el Cliente. El envío y el ABM son solo del Administrador (403 para Cajero y Cliente); la lista del Cliente, solo// del Cliente. Los programados cuya hora ya pasó "salen" al pedir la lista, como si hubiera corrido el proceso.
import { delay, http, HttpResponse } from 'msw'
import type { Level } from '@/domain/levels'
import { API_URL } from '@/shared/api/http'
import {
  firstInvalidVariable,
  type Promotion,
  type PromotionBody,
  type PromotionSend,
  type SendPromotionDto,
} from '@/features/notifications'
import { accountFromRequest } from './auth.handlers'
import { customers, errorResponse, levelOf, pointsByCustomer } from './cashier.handlers'
import { recordPromotionEmails } from './notifications.handlers'
import { isValidImage } from './rewards.handlers'

const BASE = `${API_URL}/promociones`
const LEVEL_VALUES: Level[] = ['BRONZE', 'SILVER', 'GOLD']

let nextId = 1
const sends: PromotionSend[] = []

// PROMO-CATALOGO: las dos promociones que carga la migración del backend, sin fotos
let nextPromotionId = 3
const promotions: Promotion[] = [
  {
    id: 2,
    title: 'Merienda buffet',
    description: 'Dulces, salados y bebidas calientes para compartir. Todos los domingos.',
    schedule: 'Domingos de 16:00 a 19:00',
    status: 'ACTIVE',
    horizontalPhotoUrl: null,
    verticalPhotoUrl: null,
    createdAt: '2026-12-04T12:00:00.001Z',
    updatedAt: '2026-12-04T12:00:00.001Z',
  },
  {
    id: 1,
    title: 'Pizza libre',
    description: 'Comé todas las pizzas que quieras. Te esperamos todos los viernes.',
    schedule: 'Viernes de 20:00 a 23:30',
    status: 'ACTIVE',
    horizontalPhotoUrl: null,
    verticalPhotoUrl: null,
    createdAt: '2026-12-04T12:00:00.000Z',
    updatedAt: '2026-12-04T12:00:00.000Z',
  },
]

const INVALID_IMAGE_MESSAGE = 'Usá una imagen JPG, PNG o WebP de hasta 2 MB.'

// Los mismos mensajes y largos que el backend; los textos se recortan antes de validar
function validatePromotion(body: Partial<PromotionBody>): { errors: string[]; fields: PromotionBody } {
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const schedule = typeof body.schedule === 'string' ? body.schedule.trim() : ''
  const errors: string[] = []
  if (!title) errors.push('El título es obligatorio.')
  else if (title.length > 60) errors.push('El título no puede superar los 60 caracteres.')
  if (!description) errors.push('La descripción es obligatoria.')
  else if (description.length > 300) errors.push('La descripción no puede superar los 300 caracteres.')
  if (schedule.length > 80) errors.push('Los días y horarios no pueden superar los 80 caracteres.')
  return { errors, fields: { title, description, schedule: schedule === '' ? null : schedule } }
}

function checkAdmin(request: Request, path: string) {
  const account = accountFromRequest(request)
  if (!account) return { error: errorResponse(401, 'Token inválido o vencido.', path, 'UNAUTHENTICATED') }
  if (account.role !== 'ADMIN') {
    return { error: errorResponse(403, 'No tenés permiso para realizar esta acción.', path, 'FORBIDDEN') }
  }
  return { account }
}

// Clientes activos, todos o los de un nivel (su nivel actual, con lifetimePoints)
function recipientIds(level: Level | null): number[] {
  return customers
    .filter((customer) => customer.active)
    .filter((customer) => !level || levelOf(pointsByCustomer[customer.id]?.lifetimePoints ?? 0).current === level)
    .map((customer) => customer.id)
}

// El proceso de programados (§3.7.4): los SCHEDULED con scheduledAt <= ahora pasan a SENT
function sendDueScheduled() {
  const now = Date.now()
  for (const send of sends) {
    if (send.status === 'SCHEDULED' && send.scheduledAt && new Date(send.scheduledAt).getTime() <= now) {
      const ids = recipientIds(send.level)
      send.status = 'SENT'
      send.sentAt = new Date().toISOString()
      send.recipients = ids.length
      recordPromotionEmails(send.subject, ids)
    }
  }
}

// §3.7.3, una lista de mensajes del contrato (o vacía)
function validate(body: Partial<SendPromotionDto>): string[] {
  const errors: string[] = []
  const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
  const text = typeof body.body === 'string' ? body.body.trim() : ''
  if (!subject) errors.push('El asunto es obligatorio.')
  else if (subject.length > 120) errors.push('El asunto no puede superar los 120 caracteres.')
  if (!text) errors.push('El mensaje es obligatorio.')
  else if (text.length > 1000) errors.push('El mensaje no puede superar los 1.000 caracteres.')
  const invalid = firstInvalidVariable('PROMOTION', subject, text)
  if (invalid) errors.push(`La variable ${invalid} no se puede usar en este mensaje.`)
  if (body.level !== null && body.level !== undefined && !LEVEL_VALUES.includes(body.level)) {
    errors.push('level must be one of the following values: BRONZE, SILVER, GOLD')
  }
  if (body.scheduledAt !== null && body.scheduledAt !== undefined) {
    const at = new Date(body.scheduledAt).getTime()
    if (Number.isNaN(at) || at <= Date.now()) errors.push('La fecha y hora tienen que ser posteriores a ahora.')
  }
  return errors
}

export const promotionsHandlers = [
  // §3.7.2
  http.get(`${BASE}/destinatarios`, ({ request }) => {
    const path = '/api/promociones/destinatarios'
    const { error } = checkAdmin(request, path)
    if (error) return error
    const level = new URL(request.url).searchParams.get('level')
    if (level && !LEVEL_VALUES.includes(level as Level)) {
      return errorResponse(400, ['level must be one of the following values: BRONZE, SILVER, GOLD'], path)
    }
    return HttpResponse.json({ count: recipientIds((level as Level) || null).length })
  }),

  // §3.7.3: ahora → 202 { id, queued }; programado → 201 PromotionSend
  http.post(`${BASE}/envios`, async ({ request }) => {
    const path = '/api/promociones/envios'
    const { error, account } = checkAdmin(request, path)
    if (error) return error
    const body = (await request.json()) as Partial<SendPromotionDto>
    const promotion = promotions.find((entry) => entry.id === body.promotionId)
    if (!promotion) {
      return body.promotionId === undefined
        ? errorResponse(400, ['Elegí la promoción que querés enviar.'], path)
        : errorResponse(404, 'No existe la promoción.', path)
    }
    if (promotion.status !== 'ACTIVE') {
      return errorResponse(409, 'La promoción está inactiva: activala para enviarla.', path, 'PROMOTION_NOT_ACTIVE')
    }
    const errors = validate(body)
    if (errors.length > 0) return errorResponse(400, errors, path)

    const level = body.level ?? null
    const ids = recipientIds(level)
    const scheduledAt = body.scheduledAt ?? null
    const send: PromotionSend = {
      id: nextId++,
      subject: (body.subject ?? '').trim(),
      body: (body.body ?? '').trim(),
      level,
      scheduledAt,
      status: scheduledAt ? 'SCHEDULED' : 'SENT',
      recipients: ids.length,
      sentAt: scheduledAt ? null : new Date().toISOString(),
      createdBy: {
        id: account?.employeeId ?? 0,
        firstName: account?.firstName ?? '',
        lastName: account?.lastName ?? '',
      },
      createdAt: new Date().toISOString(),
      promotionId: body.promotionId ?? null,
    }
    sends.push(send)

    if (!scheduledAt) {
      recordPromotionEmails(send.subject, ids)
      return HttpResponse.json({ id: send.id, queued: ids.length }, { status: 202 })
    }
    return HttpResponse.json(send, { status: 201 })
  }),

  // §3.7.4: los SCHEDULED por scheduledAt ascendente, con la cuenta de destinatarios de ahora
  http.get(`${BASE}/envios`, ({ request }) => {
    const { error } = checkAdmin(request, '/api/promociones/envios')
    if (error) return error
    sendDueScheduled()
    const scheduled = sends
      .filter((send) => send.status === 'SCHEDULED')
      .map((send) => ({ ...send, recipients: recipientIds(send.level).length }))
      .sort((a, b) => (a.scheduledAt ?? '').localeCompare(b.scheduledAt ?? ''))
    return HttpResponse.json(scheduled)
  }),

  // §3.7.4: 404 inexistente; 409 si ya no está SCHEDULED
  http.patch(`${BASE}/envios/:id/cancelar`, ({ request, params }) => {
    const path = `/api/promociones/envios/${String(params.id)}/cancelar`
    const { error } = checkAdmin(request, path)
    if (error) return error
    sendDueScheduled()
    const send = sends.find((entry) => entry.id === Number(params.id))
    if (!send) return errorResponse(404, 'No existe el envío.', path)
    if (send.status !== 'SCHEDULED') {
      return errorResponse(409, 'El envío ya salió o se canceló.', path, 'PROMOTION_SEND_NOT_CANCELLABLE')
    }
    send.status = 'CANCELLED'
    return HttpResponse.json(send)
  }),

  // --- PROMO-CATALOGO ---

  // Las activas que ve el Cliente, la más nueva primero
  http.get(`${API_URL}/customers/me/promociones`, ({ request }) => {
    const path = '/api/customers/me/promociones'
    const account = accountFromRequest(request)
    if (!account) return errorResponse(401, 'Token inválido o vencido.', path, 'UNAUTHENTICATED')
    if (account.role !== 'CUSTOMER') {
      return errorResponse(403, 'No tenés permiso para realizar esta acción.', path, 'FORBIDDEN')
    }
    return HttpResponse.json(
      promotions
        .filter((promotion) => promotion.status === 'ACTIVE')
        .map(({ id, title, description, schedule, horizontalPhotoUrl, verticalPhotoUrl }) => ({
          id,
          title,
          description,
          schedule,
          horizontalPhotoUrl,
          verticalPhotoUrl,
        })),
    )
  }),

  // Todas, la más nueva primero
  http.get(BASE, ({ request }) => {
    const { error } = checkAdmin(request, '/api/promociones')
    if (error) return error
    return HttpResponse.json(promotions)
  }),

  // 201 con la promoción, activa y sin fotos
  http.post(BASE, async ({ request }) => {
    const path = '/api/promociones'
    const { error } = checkAdmin(request, path)
    if (error) return error
    await delay(300)
    const { errors, fields } = validatePromotion((await request.json()) as Partial<PromotionBody>)
    if (errors.length > 0) return errorResponse(400, errors, path)
    const now = new Date().toISOString()
    const created: Promotion = {
      id: nextPromotionId++,
      ...fields,
      status: 'ACTIVE',
      horizontalPhotoUrl: null,
      verticalPhotoUrl: null,
      createdAt: now,
      updatedAt: now,
    }
    promotions.unshift(created)
    return HttpResponse.json(created, { status: 201 })
  }),

  http.put(`${BASE}/:id`, async ({ request, params }) => {
    const path = `/api/promociones/${String(params.id)}`
    const { error } = checkAdmin(request, path)
    if (error) return error
    const promotion = promotions.find((entry) => entry.id === Number(params.id))
    if (!promotion) return errorResponse(404, 'No existe la promoción.', path)
    await delay(300)
    const { errors, fields } = validatePromotion((await request.json()) as Partial<PromotionBody>)
    if (errors.length > 0) return errorResponse(400, errors, path)
    Object.assign(promotion, fields, { updatedAt: new Date().toISOString() })
    return HttpResponse.json(promotion)
  }),

  // Activar e inactivar: 409 PROMOTION_INVALID_STATUS si ya estaba así
  http.patch(`${BASE}/:id/:action`, ({ request, params }) => {
    const action = String(params.action)
    const path = `/api/promociones/${String(params.id)}/${action}`
    const { error } = checkAdmin(request, path)
    if (error) return error
    if (action !== 'activar' && action !== 'inactivar') return errorResponse(404, 'No existe la ruta.', path)
    const promotion = promotions.find((entry) => entry.id === Number(params.id))
    if (!promotion) return errorResponse(404, 'No existe la promoción.', path)
    const next = action === 'activar' ? 'ACTIVE' : 'INACTIVE'
    if (promotion.status === next) {
      const message = next === 'ACTIVE' ? 'La promoción ya está activa.' : 'La promoción ya está inactiva.'
      return errorResponse(409, message, path, 'PROMOTION_INVALID_STATUS')
    }
    promotion.status = next
    promotion.updatedAt = new Date().toISOString()
    return HttpResponse.json(promotion)
  }),

  // 204; la baja es lógica en el backend
  http.delete(`${BASE}/:id`, ({ request, params }) => {
    const path = `/api/promociones/${String(params.id)}`
    const { error } = checkAdmin(request, path)
    if (error) return error
    const index = promotions.findIndex((entry) => entry.id === Number(params.id))
    if (index === -1) return errorResponse(404, 'No existe la promoción.', path)
    promotions.splice(index, 1)
    return new HttpResponse(null, { status: 204 })
  }),

  // Subir o quitar una de las dos fotos. La URL es temporal del navegador, como la pública de Cloudinary en el backend
  http.put(`${BASE}/:id/:photo`, async ({ request, params }) => {
    const target = photoTarget(request, String(params.id), String(params.photo))
    if ('error' in target) return target.error
    await delay(400)
    const form = await request.formData().catch(() => null)
    const file = form?.get('photo')
    if (!(file instanceof File) || !(await isValidImage(file))) {
      return errorResponse(400, INVALID_IMAGE_MESSAGE, target.path, 'INVALID_IMAGE')
    }
    const current = target.promotion[target.field]
    if (current?.startsWith('blob:')) URL.revokeObjectURL(current)
    target.promotion[target.field] = URL.createObjectURL(file)
    target.promotion.updatedAt = new Date().toISOString()
    return HttpResponse.json(target.promotion)
  }),

  http.delete(`${BASE}/:id/:photo`, ({ request, params }) => {
    const target = photoTarget(request, String(params.id), String(params.photo))
    if ('error' in target) return target.error
    const current = target.promotion[target.field]
    if (!current) return errorResponse(404, 'La promoción no tiene esa foto.', target.path)
    if (current.startsWith('blob:')) URL.revokeObjectURL(current)
    target.promotion[target.field] = null
    target.promotion.updatedAt = new Date().toISOString()
    return HttpResponse.json(target.promotion)
  }),
]

// La promoción y la columna de la foto de /promociones/:id/foto-horizontal o /foto-vertical, o la respuesta de error
function photoTarget(request: Request, id: string, photo: string) {
  const path = `/api/promociones/${id}/${photo}`
  const { error } = checkAdmin(request, path)
  if (error) return { error }
  const field =
    photo === 'foto-horizontal' ? 'horizontalPhotoUrl' : photo === 'foto-vertical' ? 'verticalPhotoUrl' : null
  if (!field) return { error: errorResponse(404, 'No existe la ruta.', path) }
  const promotion = promotions.find((entry) => entry.id === Number(id))
  if (!promotion) return { error: errorResponse(404, 'No existe la promoción.', path) }
  return { promotion, field, path } as const
}
