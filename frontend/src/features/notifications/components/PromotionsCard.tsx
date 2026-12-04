// Tarjeta "Promociones" de la pestaña Mensajes. PROMO-CATALOGO: "+ Crear promoción" y debajo las promociones creadas
// (las activas las ven los clientes en el Inicio), cada una con "Enviar" (abre "Enviar promoción", ahora o programada,
// US-15) y el menú Editar / Activar o Inactivar / Eliminar. Al final, si hay, "Envíos programados" con "Cancelar envío"
// (CA-15.5). Los errores van en un aviso rojo arriba de la lista, como en el resto de la app (decisión de Melisa).
import { useState } from 'react'
import { LEVELS } from '@/domain/levels'
import { toApiError } from '@/shared/api/ApiError'
import { useToast } from '@/shared/components/feedback/useToast'
import { ActionsMenu } from '@/shared/components/ui/ActionsMenu'
import { Alert, AlertMessages } from '@/shared/components/ui/Alert'
import { Badge } from '@/shared/components/ui/Badge'
import { Button } from '@/shared/components/ui/Button'
import { Card, CardTitle } from '@/shared/components/ui/Card'
import { Icon } from '@/shared/components/ui/Icon'
import { ICONS } from '@/shared/components/ui/icons'
import { useUndoableAction } from '@/shared/hooks/useUndoableAction'
import { isoToDisplayDateTime } from '@/shared/lib/dates'
import { formatInteger } from '@/shared/lib/numbers'
import {
  useCancelPromotionSend,
  useDeletePromotion,
  usePromotions,
  useScheduledPromotions,
  useSetPromotionActive,
} from '../api/promotions.queries'
import type { Promotion, PromotionSend } from '../types/promotions'
import { PromotionFormModal } from './PromotionFormModal'
import { SendPromotionModal } from './SendPromotionModal'

function errorMessages(error: unknown, fallback: string): string[] {
  const apiError = toApiError(error)
  if (apiError.messages.length > 0) return apiError.messages
  return [fallback]
}

// "Sale el {dd/mm/aaaa hh:mm} · Todos los clientes · {n} clientes" (§3.7.5)
const scheduledLine = (send: PromotionSend) => {
  const at = send.scheduledAt ? `Sale el ${isoToDisplayDateTime(send.scheduledAt)}` : ''
  const to = send.level ? `Nivel ${LEVELS[send.level]}` : 'Todos los clientes'
  return `${at} · ${to} · ${formatInteger(send.recipients)} clientes`
}

// Miniatura con la foto horizontal o, sin foto, la ilustración genérica
function PromotionThumbnail({ promotion }: { promotion: Promotion }) {
  const [failed, setFailed] = useState(false)
  if (promotion.horizontalPhotoUrl && !failed) {
    return (
      <img
        src={promotion.horizontalPhotoUrl}
        alt=""
        className="h-[54px] w-24 shrink-0 rounded-[10px] object-cover"
        onError={() => setFailed(true)}
      />
    )
  }
  return (
    <div className="grid h-[54px] w-24 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-beige via-accent-200 to-accent-400 text-accent-700">
      <Icon d={ICONS.sparkles} className="size-5" />
    </div>
  )
}

type Editing = { promotion?: Promotion } | null

export function PromotionsCard() {
  const toast = useToast()
  const promotions = usePromotions()
  const scheduled = useScheduledPromotions()
  const cancel = useCancelPromotionSend()
  const setActive = useSetPromotionActive()
  const remove = useDeletePromotion()
  const runUndoable = useUndoableAction()
  const [editing, setEditing] = useState<Editing>(null)
  const [sending, setSending] = useState<Promotion | null>(null)
  // Las que se están eliminando (con la ventana para deshacer) no se muestran
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<number>>(new Set())
  // Error de la última acción de la tarjeta; se borra con la próxima
  const [actionError, setActionError] = useState<string[] | null>(null)

  const cancelSend = (send: PromotionSend) => {
    setActionError(null)
    cancel.mutate(send.id, {
      onSuccess: () => toast('Se canceló el envío programado.'),
      onError: (error) => setActionError(errorMessages(error, 'No se pudo cancelar el envío. Intentá nuevamente.')),
    })
  }

  const toggleActive = (promotion: Promotion) => {
    setActionError(null)
    const active = promotion.status !== 'ACTIVE'
    setActive.mutate(
      { id: promotion.id, active },
      {
        onSuccess: () =>
          toast(active ? 'La promoción ya se ve en la app.' : 'La promoción dejó de verse en la app.'),
        onError: (error) => setActionError(errorMessages(error, 'No se pudo cambiar el estado. Intentá nuevamente.')),
      },
    )
  }

  const requestDelete = (promotion: Promotion) => {
    setActionError(null)
    const show = () =>
      setHiddenIds((current) => {
        const next = new Set(current)
        next.delete(promotion.id)
        return next
      })
    setHiddenIds((current) => new Set(current).add(promotion.id))
    runUndoable({
      message: 'Promoción eliminada',
      commit: () => remove.mutateAsync(promotion.id),
      onUndo: show,
      onError: show,
    })
  }

  const items = (promotions.data ?? []).filter((promotion) => !hiddenIds.has(promotion.id))
  const sends = scheduled.data ?? []

  return (
    <Card compact>
      {/* El botón centrado en vertical respecto del título y el texto (pedido de Melisa) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-[1_1_320px]">
          <CardTitle>Promociones</CardTitle>
          <p className="mt-1 text-[#5c5249]">
            Las promociones activas las ven los clientes en el Inicio de la app. Desde cada una podés enviarla por
            correo, ahora o en una fecha y hora.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setActionError(null)
            setEditing({})
          }}
        >
          + Crear promoción
        </Button>
      </div>

      {actionError && (
        <Alert variant="error" className="mt-4">
          <AlertMessages messages={actionError} />
        </Alert>
      )}

      {promotions.isError && (
        <Alert variant="error" className="mt-4">
          <p>
            No se pudieron cargar las promociones.{' '}
            <button
              type="button"
              onClick={() => void promotions.refetch()}
              className="cursor-pointer font-semibold underline underline-offset-2"
            >
              Reintentar
            </button>
          </p>
        </Alert>
      )}

      {promotions.isSuccess && items.length === 0 && (
        <p className="mt-4 rounded-[14px] border border-dashed border-[#f6d0b1] px-4 py-5 text-center text-sm text-[#7a6e63]">
          Todavía no hay promociones. Creá la primera para que la vean los clientes.
        </p>
      )}

      {items.length > 0 && (
        <ul className="mt-4 overflow-hidden rounded-[14px] border border-[#f6d0b1] bg-white">
          {items.map((promotion) => {
            const active = promotion.status === 'ACTIVE'
            return (
              <li
                key={promotion.id}
                className="flex flex-wrap items-center gap-3 px-4 py-3 even:bg-[#fdf3e9] [&:not(:last-child)]:border-b [&:not(:last-child)]:border-[#fbe6d4]"
              >
                <PromotionThumbnail promotion={promotion} />
                <div className="min-w-[180px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm">{promotion.title}</strong>
                    <Badge variant={active ? 'success' : 'neutral'}>{active ? 'Activa' : 'Inactiva'}</Badge>
                  </div>
                  <p className="line-clamp-1 text-[13px] text-[#7a6e63]">
                    {promotion.schedule ? `${promotion.schedule} · ` : ''}
                    {promotion.description}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={!active}
                    title={active ? undefined : 'Activala para poder enviarla'}
                    onClick={() => {
                      setActionError(null)
                      setSending(promotion)
                    }}
                  >
                    <Icon d={ICONS.mail} className="size-4" />
                    Enviar
                  </Button>
                  <ActionsMenu
                    label={`Acciones de ${promotion.title}`}
                    items={[
                      { label: 'Editar', icon: ICONS.pencil, onSelect: () => setEditing({ promotion }) },
                      {
                        label: active ? 'Inactivar' : 'Activar',
                        icon: active ? ICONS.eyeOff : ICONS.eye,
                        disabled: setActive.isPending && setActive.variables?.id === promotion.id,
                        onSelect: () => toggleActive(promotion),
                      },
                      { label: 'Eliminar', danger: true, onSelect: () => requestDelete(promotion) },
                    ]}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {scheduled.isError && (
        <Alert variant="error" className="mt-4">
          <p>
            No se pudieron cargar los envíos programados.{' '}
            <button
              type="button"
              onClick={() => void scheduled.refetch()}
              className="cursor-pointer font-semibold underline underline-offset-2"
            >
              Reintentar
            </button>
          </p>
        </Alert>
      )}

      {sends.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-bold tracking-wide text-[#7e3e20] uppercase">Envíos programados</p>
          <ul className="overflow-hidden rounded-[14px] border border-[#f6d0b1] bg-white">
            {sends.map((send) => (
              <li
                key={send.id}
                className="flex flex-wrap items-center justify-between gap-2.5 even:bg-[#fdf3e9] px-4 py-2.5 last:border-b-0"
              >
                <div className="min-w-[200px] flex-1">
                  <strong className="text-sm">{send.subject}</strong>
                  <p className="text-[13px] text-[#7a6e63]">{scheduledLine(send)}</p>
                </div>
                <Button
                  loading={cancel.isPending && cancel.variables === send.id}
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={cancel.isPending && cancel.variables === send.id}
                  onClick={() => cancelSend(send)}
                >
                  Cancelar envío
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {editing && <PromotionFormModal promotion={editing.promotion} onClose={() => setEditing(null)} />}
      {sending && <SendPromotionModal promotion={sending} onClose={() => setSending(null)} />}
    </Card>
  )
}
