// Hooks del envío de promociones (US-15) y del catálogo de promociones del local (PROMO-CATALOGO): conectan la tarjeta y
// los modales con promotions.api.ts.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Level } from '@/domain/levels'
import type { PromotionBody, PromotionPhotoKind, SendPromotionDto } from '../types/promotions'
import { notificationsKeys } from './notifications.keys'
import {
  cancelPromotionSend,
  createPromotion,
  deletePromotion,
  deletePromotionPhoto,
  getPromotions,
  getPromotionRecipients,
  getScheduledPromotions,
  sendPromotion,
  setPromotionActive,
  updatePromotion,
  uploadPromotionPhoto,
} from './promotions.api'

// "Envíos programados" (§3.7.4)
export const useScheduledPromotions = () =>
  useQuery({
    queryKey: notificationsKeys.scheduledPromotions(),
    queryFn: getScheduledPromotions,
  })

// "Le llega a {n} clientes activos." (§3.7.2). Mientras carga otro destinatario se sigue viendo el
// último número (decisión de Melisa).
export const usePromotionRecipients = (level: Level | null, enabled = true) =>
  useQuery({
    queryKey: notificationsKeys.promotionRecipients(level),
    queryFn: () => getPromotionRecipients(level),
    placeholderData: keepPreviousData,
    enabled,
  })

// Enviar ahora o programar (§3.7.3). Cambian los programados y, al salir, el historial.
export const useSendPromotion = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: SendPromotionDto) => sendPromotion(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: notificationsKeys.scheduledPromotions() })
      void qc.invalidateQueries({ queryKey: notificationsKeys.history() })
    },
  })
}

// Cancelar un programado (§3.7.4). Con éxito o con 409/404 se vuelve a pedir la lista.
export const useCancelPromotionSend = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => cancelPromotionSend(id),
    onSettled: () => qc.invalidateQueries({ queryKey: notificationsKeys.scheduledPromotions() }),
  })
}

// --- PROMO-CATALOGO ---

// Las promociones del local, la más nueva primero
export const usePromotions = () =>
  useQuery({
    queryKey: notificationsKeys.promotions(),
    queryFn: getPromotions,
  })

// Cualquier cambio del catálogo vuelve a pedir la lista
const useCatalogMutation = <TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => qc.invalidateQueries({ queryKey: notificationsKeys.promotions() }),
  })
}

// Crear (sin id) o editar (con id)
export const useSavePromotion = () =>
  useCatalogMutation(({ id, body }: { id?: number; body: PromotionBody }) =>
    id === undefined ? createPromotion(body) : updatePromotion(id, body),
  )

export const useSetPromotionActive = () =>
  useCatalogMutation(({ id, active }: { id: number; active: boolean }) => setPromotionActive(id, active))

export const useDeletePromotion = () => useCatalogMutation((id: number) => deletePromotion(id))

// Sube (con archivo) o quita (sin archivo) una de las dos fotos
export const usePromotionPhoto = () =>
  useCatalogMutation(({ id, kind, file }: { id: number; kind: PromotionPhotoKind; file: File | null }) =>
    file ? uploadPromotionPhoto(id, kind, file) : deletePromotionPhoto(id, kind),
  )
