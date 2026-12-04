// PROMO-CATALOGO: modal "Crear promoción" / "Editar promoción". Título, descripción, días y horarios (opcional) y las dos
// fotos: la horizontal (carrusel del Inicio del Cliente) y la vertical (detalle). Como en "Crear recompensa", las fotos
// se aplican al guardar: primero los textos y después cada foto elegida o quitada, con el id de la promoción.
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toApiError } from '@/shared/api/ApiError'
import { useToast } from '@/shared/components/feedback/useToast'
import { FormField } from '@/shared/components/forms/FormField'
import { ImagePicker } from '@/shared/components/forms/ImagePicker'
import { Alert, AlertMessages } from '@/shared/components/ui/Alert'
import { Button } from '@/shared/components/ui/Button'
import { Icon } from '@/shared/components/ui/Icon'
import { ICONS } from '@/shared/components/ui/icons'
import { Input } from '@/shared/components/ui/Input'
import { Modal } from '@/shared/components/ui/Modal'
import { Textarea } from '@/shared/components/ui/Textarea'
import { useModalEscape } from '@/shared/hooks/useModalEscape'
import { useUnsavedChangesGuard } from '@/shared/hooks/useUnsavedChangesGuard'
import { cn } from '@/shared/lib/utils'
import { usePromotionPhoto, useSavePromotion } from '../api/promotions.queries'
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_SCHEDULE_LENGTH,
  MAX_TITLE_LENGTH,
  promotionSchema,
  type PromotionFormValues,
} from '../schemas/promotion.schema'
import type { Promotion, PromotionPhotoKind } from '../types/promotions'

// Una foto elegida para subir o la guardada para quitar; null = no cambia
type PhotoChange = { kind: 'file'; file: File } | { kind: 'remove' } | null

// Tamaños recomendados: 16:9 para el carrusel y 4:5 para el detalle (se recortan para llenar el espacio)
const PHOTO_SPECS: Record<
  PromotionPhotoKind,
  { label: string; hint: string; preview: string; crop: { aspect: number; width: number; height: number } }
> = {
  horizontal: {
    crop: { aspect: 16 / 9, width: 1600, height: 900 },
    label: 'Foto horizontal (la ven en el Inicio)',
    hint: 'Recomendado: 1600 × 900 px (horizontal, 16:9). JPG, PNG o WebP de hasta 2 MB.',
    preview: 'h-[72px] w-32 rounded-[12px]',
  },
  vertical: {
    crop: { aspect: 4 / 5, width: 1080, height: 1350 },
    label: 'Foto vertical (la ven al abrir la promoción)',
    hint: 'Recomendado: 1080 × 1350 px (vertical, 4:5). JPG, PNG o WebP de hasta 2 MB.',
    preview: 'h-[100px] w-20 rounded-[12px]',
  },
}

const PHOTO_NOT_SAVED = 'La promoción se guardó, pero no se pudo guardar una de las fotos. Probá de nuevo.'

function GenericPhoto({ className }: { className: string }) {
  return (
    <div
      className={cn(
        'grid shrink-0 place-items-center bg-gradient-to-br from-beige via-accent-200 to-accent-400 text-accent-700',
        className,
      )}
    >
      <Icon d={ICONS.sparkles} className="size-6" />
    </div>
  )
}

type PromotionFormModalProps = {
  /** Sin promoción = Crear */
  promotion?: Promotion
  onClose: () => void
}

export function PromotionFormModal({ promotion, onClose }: PromotionFormModalProps) {
  const toast = useToast()
  const save = useSavePromotion()
  const photo = usePromotionPhoto()
  const [serverError, setServerError] = useState<string[] | null>(null)
  const [photoErrors, setPhotoErrors] = useState<Record<PromotionPhotoKind, string | null>>({
    horizontal: null,
    vertical: null,
  })
  const [photoChanges, setPhotoChanges] = useState<Record<PromotionPhotoKind, PhotoChange>>({
    horizontal: null,
    vertical: null,
  })
  // Si al crear falla una foto, el modal sigue abierto en modo Editar con la promoción ya creada
  const [savedId, setSavedId] = useState<number | undefined>(promotion?.id)

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty },
  } = useForm<PromotionFormValues>({
    resolver: zodResolver(promotionSchema),
    defaultValues: {
      title: promotion?.title ?? '',
      description: promotion?.description ?? '',
      schedule: promotion?.schedule ?? '',
    },
    mode: 'onChange',
  })
  const hasPhotoChanges = photoChanges.horizontal !== null || photoChanges.vertical !== null
  const { guard, dialog: unsavedDialog } = useUnsavedChangesGuard(isDirty || hasPhotoChanges)
  const requestClose = guard(onClose)
  useModalEscape(requestClose)

  const description = useWatch({ control, name: 'description' }) ?? ''
  const pending = save.isPending || photo.isPending

  const onSubmit = handleSubmit(async (form) => {
    setServerError(null)
    setPhotoErrors({ horizontal: null, vertical: null })
    let id = savedId
    try {
      // Los textos se mandan al crear, o al editar si cambiaron
      if (id === undefined || isDirty) {
        const saved = await save.mutateAsync({
          id,
          body: { title: form.title, description: form.description, schedule: form.schedule === '' ? null : form.schedule },
        })
        id = saved.id
        setSavedId(saved.id)
      }
    } catch (error) {
      const apiError = toApiError(error)
      setServerError(apiError.messages.length > 0 ? apiError.messages : ['No se pudo guardar la promoción.'])
      return
    }

    for (const kind of ['horizontal', 'vertical'] as const) {
      const change = photoChanges[kind]
      if (!change) continue
      try {
        await photo.mutateAsync({ id, kind, file: change.kind === 'file' ? change.file : null })
        setPhotoChanges((current) => ({ ...current, [kind]: null }))
      } catch (error) {
        const apiError = toApiError(error)
        if (apiError.code === 'INVALID_IMAGE') {
          setPhotoErrors((current) => ({ ...current, [kind]: apiError.messages[0] ?? null }))
        }
        setServerError([PHOTO_NOT_SAVED])
        return
      }
    }

    toast(promotion ? 'Se guardaron los cambios de la promoción.' : 'Se creó la promoción.')
    onClose()
  })

  const photoPicker = (kind: PromotionPhotoKind) => {
    const spec = PHOTO_SPECS[kind]
    const savedUrl = kind === 'horizontal' ? (promotion?.horizontalPhotoUrl ?? null) : (promotion?.verticalPhotoUrl ?? null)
    return (
      <ImagePicker
        label={spec.label}
        photoUrl={savedUrl}
        previewAlt={spec.label}
        previewClassName={spec.preview}
        placeholder={<GenericPhoto className={spec.preview} />}
        hint={spec.hint}
        crop={spec.crop}
        error={photoErrors[kind]}
        disabled={pending}
        onSelect={(file) => {
          setPhotoErrors((current) => ({ ...current, [kind]: null }))
          setPhotoChanges((current) => ({ ...current, [kind]: { kind: 'file', file } }))
        }}
        onRemove={() => {
          setPhotoErrors((current) => ({ ...current, [kind]: null }))
          // Una elegida y no subida solo se descarta; la guardada se quita al guardar
          setPhotoChanges((current) => ({ ...current, [kind]: savedUrl ? { kind: 'remove' } : null }))
        }}
      />
    )
  }

  return (
    <Modal title={promotion ? 'Editar promoción' : 'Crear promoción'} onClose={requestClose} className="max-w-[640px]">
      <form onSubmit={onSubmit} noValidate className="space-y-3">
        {serverError && (
          <Alert variant="error">
            <AlertMessages messages={serverError} />
          </Alert>
        )}

        <FormField id="promotion-title" label="Título" error={errors.title?.message}>
          <Input
            id="promotion-title"
            maxLength={MAX_TITLE_LENGTH}
            placeholder="Ej: Pizza libre"
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? 'promotion-title-error' : undefined}
            {...register('title')}
          />
        </FormField>

        <FormField id="promotion-description" label="Descripción" error={errors.description?.message}>
          <Textarea
            id="promotion-description"
            rows={3}
            maxLength={MAX_DESCRIPTION_LENGTH}
            placeholder="Ej: Comé todas las pizzas que quieras. Te esperamos todos los viernes."
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? 'promotion-description-error' : 'promotion-description-count'}
            {...register('description')}
          />
        </FormField>
        <p id="promotion-description-count" className="-mt-2 text-right text-[11px] text-[#7a6e63]">
          {description.length}/{MAX_DESCRIPTION_LENGTH}
        </p>

        <FormField id="promotion-schedule" label="Días y horarios" optional error={errors.schedule?.message}>
          <Input
            id="promotion-schedule"
            maxLength={MAX_SCHEDULE_LENGTH}
            placeholder="Ej: Viernes de 20:00 a 23:30"
            aria-invalid={errors.schedule ? true : undefined}
            aria-describedby={errors.schedule ? 'promotion-schedule-error' : undefined}
            {...register('schedule')}
          />
        </FormField>

        <div className="grid gap-4 border-t border-[#fbe6d4] pt-3">
          {photoPicker('horizontal')}
          {photoPicker('vertical')}
          <p className="text-[12px] text-[#7a6e63]">
            Sin foto, los clientes ven una ilustración genérica. Si falta la vertical, el detalle usa la horizontal.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={requestClose}>
            Cancelar
          </Button>
          <Button loading={pending} type="submit" disabled={pending}>
            {promotion ? 'Guardar cambios' : 'Crear promoción'}
          </Button>
        </div>
      </form>
      {unsavedDialog}
    </Modal>
  )
}
