// Foto de perfil del Cliente o, sin foto, sus iniciales (FOTO-PERFIL, contrato S5 §3.5.3). La ven el
// Cliente, el Cajero y el Administrador.
import { useState } from 'react'
import { cn } from '@/shared/lib/utils'

type AvatarProps = {
  firstName: string
  lastName: string
  photoUrl?: string | null
  /** Tamaño y tamaño de letra, por ejemplo "size-12 text-base" */
  className?: string
}

export function Avatar({ firstName, lastName, photoUrl, className }: AvatarProps) {
  // La URL firmada vence a la hora: si ya no carga, quedan las iniciales
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const base = 'shrink-0 rounded-full border border-accent-200'

  if (photoUrl && photoUrl !== failedUrl) {
    return (
      <img
        src={photoUrl}
        alt={`Foto de ${firstName} ${lastName}`}
        className={cn(base, 'block object-cover', className)}
        onError={() => setFailedUrl(photoUrl)}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(base, 'grid place-items-center bg-accent-50 font-heading font-bold text-accent-800', className)}
    >
      {`${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()}
    </span>
  )
}
