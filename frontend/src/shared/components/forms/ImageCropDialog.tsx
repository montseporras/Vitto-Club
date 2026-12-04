// Panel "Encuadrá la foto" que abre ImagePicker al elegir una imagen: se arrastra para moverla y se acerca con el control
// (o la rueda del mouse), con un marco del tamaño en que se va a ver (redondo para la foto de perfil). Al aceptar, recorta
// esa parte con un canvas y devuelve un JPG nuevo del tamaño indicado, que es el que se sube al backend.
import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { useModalEscape } from '@/shared/hooks/useModalEscape'
import { cn } from '@/shared/lib/utils'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

export type ImageCrop = {
  /** Ancho / alto del recorte (1 = cuadrado, 16 / 9 = horizontal) */
  aspect: number
  /** 'circle' muestra el marco redondo (foto de perfil); el archivo igual sale cuadrado */
  shape?: 'rect' | 'circle'
  /** Tamaño máximo del archivo que sale, en px (no se agranda una foto más chica) */
  width: number
  height: number
}

type ImageCropDialogProps = {
  file: File
  crop: ImageCrop
  onConfirm: (file: File) => void
  onCancel: () => void
  /** La imagen no se pudo abrir (por ejemplo, un archivo que no es una foto) */
  onInvalid: () => void
}

const MAX_ZOOM = 3
const MAX_BYTES = 2 * 1024 * 1024
// Ancho máximo del marco en pantalla
const FRAME_MAX_WIDTH = 440

// zoom y el punto de la foto (en fracciones de su ancho y alto) que queda en el centro del marco. Así no depende del
// tamaño del marco en pantalla
type View = { zoom: number; centerX: number; centerY: number }

export function ImageCropDialog({ file, crop, onConfirm, onCancel, onInvalid }: ImageCropDialogProps) {
  // La foto ya cargada, con su URL temporal (se libera al cerrar)
  const [loaded, setLoaded] = useState<{ url: string; image: HTMLImageElement } | null>(null)
  const image = loaded?.image ?? null
  const [frameWidth, setFrameWidth] = useState(0)
  const [view, setView] = useState<View>({ zoom: 1, centerX: 0.5, centerY: 0.5 })
  const [saving, setSaving] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pointerX: number; pointerY: number; centerX: number; centerY: number } | null>(null)
  useModalEscape(onCancel)

  const onInvalidRef = useRef(onInvalid)
  useEffect(() => {
    onInvalidRef.current = onInvalid
  })

  // Carga la imagen para conocer su tamaño real. La URL se crea y se libera en el mismo efecto: en desarrollo React lo
  // corre dos veces y una URL liberada ya no carga
  useEffect(() => {
    const url = URL.createObjectURL(file)
    let active = true
    const img = new Image()
    img.onload = () => {
      if (active) setLoaded({ url, image: img })
    }
    img.onerror = () => {
      if (active) onInvalidRef.current()
    }
    img.src = url
    return () => {
      active = false
      URL.revokeObjectURL(url)
    }
  }, [file])

  // El marco ocupa el ancho disponible, hasta FRAME_MAX_WIDTH, y no más de la mitad del alto de la pantalla (la foto
  // vertical de las promociones)
  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const measure = () =>
      setFrameWidth(Math.min(FRAME_MAX_WIDTH, element.clientWidth, window.innerHeight * 0.5 * crop.aspect))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [crop.aspect])

  const frameHeight = frameWidth / crop.aspect
  // Escala con la que la foto cubre justo el marco (zoom 1)
  const baseScale = image ? Math.max(frameWidth / image.naturalWidth, frameHeight / image.naturalHeight) : 1

  // Mantiene la foto cubriendo todo el marco: no se puede correr tanto que quede un hueco
  const clamp = (next: View): View => {
    if (!image) return next
    const scale = baseScale * next.zoom
    const halfX = frameWidth / 2 / (image.naturalWidth * scale)
    const halfY = frameHeight / 2 / (image.naturalHeight * scale)
    return {
      zoom: next.zoom,
      centerX: Math.min(1 - halfX, Math.max(halfX, next.centerX)),
      centerY: Math.min(1 - halfY, Math.max(halfY, next.centerY)),
    }
  }

  const scale = baseScale * view.zoom
  // Dónde queda la esquina de la foto dentro del marco
  const offsetX = image ? frameWidth / 2 - view.centerX * image.naturalWidth * scale : 0
  const offsetY = image ? frameHeight / 2 - view.centerY * image.naturalHeight * scale : 0

  // Acerca o aleja dejando quieto el centro del marco
  const zoomTo = (zoom: number) =>
    setView((current) => clamp({ ...current, zoom: Math.min(MAX_ZOOM, Math.max(1, zoom)) }))

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointerX: event.clientX, pointerY: event.clientY, centerX: view.centerX, centerY: view.centerY }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current
    if (!start || !image) return
    setView((current) =>
      clamp({
        zoom: current.zoom,
        centerX: start.centerX - (event.clientX - start.pointerX) / (image.naturalWidth * scale),
        centerY: start.centerY - (event.clientY - start.pointerY) / (image.naturalHeight * scale),
      }),
    )
  }
  const endDrag = () => {
    drag.current = null
  }
  const onWheel = (event: WheelEvent<HTMLDivElement>) => zoomTo(view.zoom - event.deltaY * 0.002)

  const confirm = async () => {
    if (!image) return
    setSaving(true)
    // La parte de la foto original que queda dentro del marco
    const source = { x: -offsetX / scale, y: -offsetY / scale, width: frameWidth / scale, height: frameHeight / scale }
    const factor = Math.min(1, source.width / crop.width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(crop.width * factor)
    canvas.height = Math.round(crop.height * factor)
    const context = canvas.getContext('2d')
    if (!context) {
      setSaving(false)
      return
    }
    // Fondo blanco por si la foto tiene partes transparentes (el JPG no las guarda)
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, source.x, source.y, source.width, source.height, 0, 0, canvas.width, canvas.height)

    // Si quedara de más de 2 MB, baja la calidad hasta que entre
    let blob: Blob | null = null
    for (const quality of [0.9, 0.8, 0.7, 0.6]) {
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
      if (blob && blob.size <= MAX_BYTES) break
    }
    setSaving(false)
    if (!blob) return
    const name = file.name.replace(/\.[^.]+$/, '') || 'foto'
    onConfirm(new File([blob], `${name}.jpg`, { type: 'image/jpeg' }))
  }

  const circle = crop.shape === 'circle'

  return (
    <Modal
      title="Encuadrá la foto"
      description="Arrastrá la foto para elegir qué parte se ve y acercala con el control."
      onClose={onCancel}
      className="max-w-[520px]"
    >
      <div ref={containerRef} className="grid justify-items-center gap-4">
        <div
          className="relative cursor-grab touch-none overflow-hidden rounded-[14px] bg-[#2b1409] select-none active:cursor-grabbing"
          style={{ width: frameWidth, height: frameHeight }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onWheel={onWheel}
        >
          {loaded && (
            <img
              src={loaded.url}
              alt="Foto elegida"
              draggable={false}
              className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
              style={{
                width: loaded.image.naturalWidth,
                height: loaded.image.naturalHeight,
                transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
              }}
            />
          )}
          {/* El círculo de la foto de perfil: afuera se oscurece */}
          {circle && (
            <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgba(43,20,9,0.55)] ring-2 ring-white/80" />
          )}
          {!circle && <div className="pointer-events-none absolute inset-0 rounded-[14px] ring-2 ring-white/80 ring-inset" />}
        </div>

        <label className="flex w-full max-w-[440px] items-center gap-3 text-sm font-semibold text-[#3b2a20]">
          <span>Acercar</span>
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={view.zoom}
            disabled={!image}
            onChange={(event) => zoomTo(Number(event.target.value))}
            className="flex-1 cursor-pointer accent-[#a8532a]"
          />
        </label>

        <div className={cn('flex w-full justify-end gap-2')}>
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="button" loading={saving} disabled={!image || saving} onClick={() => void confirm()}>
            Usar esta foto
          </Button>
        </div>
      </div>
    </Modal>
  )
}
