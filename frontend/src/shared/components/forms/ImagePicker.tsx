// Selector de imagen con vista previa (US-34; lo reusan FOTO-PERFIL y PROMO-CATALOGO). Muestra la foto guardada, la
// elegida o lo que pase la pantalla cuando no hay ninguna (la imagen genérica), con "Elegir imagen" y "Quitar". Revisa
// el tipo y el tamaño antes de seguir (contrato S5 §3.5.1) y, si no sirve, dice por qué con "Elegir otra foto". Con
// `crop`, abre "Encuadrá la foto" y lo que se guarda es el recorte. No sube nada: la pantalla decide cuándo guardar.
import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { buttonVariants } from '@/styles/ui'
import { cn } from '@/shared/lib/utils'
import { Button } from '../ui/Button'
import { ImageCropDialog, type ImageCrop } from './ImageCropDialog'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 2 * 1024 * 1024
const TOO_HEAVY_MESSAGE = 'La foto es muy pesada: el máximo es 2 MB. Elegí otra foto más chica.'
const INVALID_TYPE_MESSAGE = 'Ese archivo no es una foto válida. Elegí una imagen JPG, PNG o WebP.'

type ImagePickerProps = {
  label: string
  /** Foto guardada; `null` = no tiene */
  photoUrl: string | null
  /** Lo que se ve sin foto (la imagen genérica) */
  placeholder: ReactNode
  /** Texto alternativo de la vista previa */
  previewAlt: string
  hint?: string
  /** Error que viene del backend (por ejemplo, el 400 INVALID_IMAGE) */
  error?: string | null
  disabled?: boolean
  previewClassName?: string
  chooseLabel?: string
  removeLabel?: string
  /** Si se pasa, al elegir una foto se abre el panel para encuadrarla */
  crop?: ImageCrop
  onSelect: (file: File) => void
  onRemove: () => void
}

type Selection = { kind: 'file'; url: string } | { kind: 'removed' } | null

export function ImagePicker({
  label,
  photoUrl,
  placeholder,
  previewAlt,
  hint,
  error,
  disabled,
  previewClassName = 'size-24 rounded-[14px]',
  chooseLabel = 'Elegir imagen',
  removeLabel = 'Quitar',
  crop,
  onSelect,
  onRemove,
}: ImagePickerProps) {
  const id = useId()
  const [selection, setSelection] = useState<Selection>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  // La foto elegida que se está encuadrando
  const [cropping, setCropping] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // Una imagen que el navegador no puede mostrar (por ejemplo, un PDF renombrado) deja la genérica
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  // La URL temporal de la imagen elegida se libera al reemplazarla y al cerrar
  const fileUrlRef = useRef<string | null>(null)
  useEffect(
    () => () => {
      if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current)
    },
    [],
  )

  const releaseFileUrl = () => {
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current)
    fileUrlRef.current = null
  }

  const previewUrl =
    selection?.kind === 'file' ? selection.url : selection?.kind === 'removed' ? null : photoUrl
  const shownError = localError ?? error ?? null
  const errorId = `${id}-error`
  const hintId = `${id}-hint`

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Se vacía para que elegir el mismo archivo otra vez vuelva a avisar
    event.target.value = ''
    if (!file) return
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setLocalError(INVALID_TYPE_MESSAGE)
      return
    }
    if (file.size > MAX_BYTES) {
      setLocalError(TOO_HEAVY_MESSAGE)
      return
    }
    setLocalError(null)
    if (crop) setCropping(file)
    else accept(file)
  }

  const accept = (file: File) => {
    releaseFileUrl()
    const url = URL.createObjectURL(file)
    fileUrlRef.current = url
    setSelection({ kind: 'file', url })
    onSelect(file)
  }

  const remove = () => {
    releaseFileUrl()
    setLocalError(null)
    setSelection({ kind: 'removed' })
    onRemove()
  }

  return (
    <div className="grid gap-1.5">
      <p className="text-sm font-semibold text-[#3b2a20]">{label}</p>
      <div className="flex flex-wrap items-center gap-3.5">
        {previewUrl && previewUrl !== failedUrl ? (
          <img
            src={previewUrl}
            alt={previewAlt}
            className={cn('block shrink-0 object-cover', previewClassName)}
            onError={() => setFailedUrl(previewUrl)}
          />
        ) : (
          placeholder
        )}
        <div className="grid justify-items-start gap-1.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor={`${id}-file`}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'sm' }),
                'cursor-pointer rounded-lg focus-within:ring-2 focus-within:ring-[#a8532a]/40',
                disabled && 'pointer-events-none opacity-50',
              )}
            >
              {chooseLabel}
              <input
                ref={inputRef}
                id={`${id}-file`}
                type="file"
                accept={ACCEPTED_TYPES.join(',')}
                className="sr-only"
                disabled={disabled}
                aria-invalid={shownError ? true : undefined}
                aria-describedby={shownError ? errorId : hint ? hintId : undefined}
                onChange={onFileChange}
              />
            </label>
            {previewUrl && (
              <Button
                type="button"
                variant="ghost"
                disabled={disabled}
                size="sm"
                className="rounded-lg"
                onClick={remove}
              >
                {removeLabel}
              </Button>
            )}
          </div>
          {hint && (
            <p id={hintId} className="text-[11px] text-[#7a6e63]">
              {hint}
            </p>
          )}
          {shownError && (
            <div
              id={errorId}
              role="alert"
              className="grid justify-items-start gap-1.5 rounded-[10px] border border-[#f0b9a0] bg-[#fdeee6] px-3 py-2 text-[13px] font-semibold text-[#9a3f17]"
            >
              <p>{shownError}</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="rounded-lg"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
              >
                Elegir otra foto
              </Button>
            </div>
          )}
        </div>
      </div>
      {cropping && crop && (
        <ImageCropDialog
          file={cropping}
          crop={crop}
          onCancel={() => setCropping(null)}
          onInvalid={() => {
            setCropping(null)
            setLocalError(INVALID_TYPE_MESSAGE)
          }}
          onConfirm={(cropped) => {
            setCropping(null)
            accept(cropped)
          }}
        />
      )}
    </div>
  )
}
