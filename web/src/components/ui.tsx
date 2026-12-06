import { useState, type ReactNode } from 'react'
import type { Photo } from '@/data/photos'

/** Ícono de regalo (el "gift" de Lucide, dibujado acá para no sumar la librería). */
export function GiftIcon({ size = 15, stroke = 'currentColor' }: { size?: number; stroke?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13" />
      <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5" />
    </svg>
  )
}

/**
 * Foto de una recompensa de Vitto Club o, sin foto (o si no carga), la imagen genérica del regalo, con
 * los mismos colores que la app (frontend/src/features/rewards/components/RewardImage.tsx).
 */
export function RewardPhoto({
  photoUrl,
  className,
  iconSize = 22,
}: {
  photoUrl: string | null
  className: string
  iconSize?: number
}) {
  // La URL que no cargó; si cambia la foto, se vuelve a intentar
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (photoUrl && photoUrl !== failedUrl) {
    return (
      <img
        src={photoUrl}
        alt=""
        className={`block object-cover ${className}`}
        onError={() => setFailedUrl(photoUrl)}
      />
    )
  }
  return (
    <span aria-hidden="true" className={`grid place-items-center bg-[#fbe6d4] text-[#a8532a] ${className}`}>
      <GiftIcon size={iconSize} />
    </span>
  )
}

/** Punto que late (data-anim="pulse") con su punto fijo encima. */
export function PulseDot({ size, color }: { size: number; color: string }) {
  return (
    <span className="relative flex-none" style={{ width: size, height: size }}>
      <span data-anim="pulse" className="absolute inset-0 rounded-full" style={{ background: color }} />
      <span className="absolute inset-0 rounded-full" style={{ background: color }} />
    </span>
  )
}

/** Etiqueta de sección, con la rayita naranja opcional. */
export function Kicker({
  children,
  line = false,
  color,
  anim = true,
}: {
  children: ReactNode
  line?: boolean
  color?: string
  anim?: boolean
}) {
  return (
    <span data-anim={anim ? 'reveal' : undefined} className="kicker" style={color ? { color } : undefined}>
      {line && <span className="kicker-line" />}
      {children}
    </span>
  )
}

/** Foto que llena su contenedor (object-fit: cover). */
export function PhotoFill({ photo, alt, className = '' }: { photo: Photo; alt: string; className?: string }) {
  return (
    <span className={`absolute inset-0 block bg-placeholder ${className}`}>
      <img src={photo.src} alt={alt} loading="lazy" className="block h-full w-full object-cover" />
    </span>
  )
}
