/*
 * Recompensas reales de Vitto Club (decisión de Denise): las pide al backend, a
 * GET /api/recompensas/publicas, que no necesita sesión. Devuelve las últimas 6 creadas que se pueden
 * canjear hoy, así que la landing nunca muestra una recompensa inventada ni una que no existe.
 */
import { useEffect, useState } from 'react'

export type Reward = {
  id: number
  name: string
  description: string | null
  points: number
  /** null = sin foto: se muestra la imagen genérica, igual que en la app */
  photoUrl: string | null
}

// En desarrollo, Vite manda /api al backend (vite.config.ts). En producción es el mismo dominio.
const API_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')

function isReward(value: unknown): value is Reward {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Record<string, unknown>
  return (
    typeof r.id === 'number' &&
    typeof r.name === 'string' &&
    typeof r.points === 'number' &&
    (r.description === null || typeof r.description === 'string') &&
    (r.photoUrl === null || typeof r.photoUrl === 'string')
  )
}

/**
 * Las fotos de Cloudinary se piden con f_auto,q_auto: Cloudinary manda WebP o AVIF según el navegador,
 * con la misma calidad y menos peso. Solo cambia el link que usa la landing; la foto guardada no se toca.
 */
function optimizedPhoto(url: string | null): string | null {
  if (!url || !url.includes('res.cloudinary.com') || url.includes('/upload/f_auto')) return url
  return url.replace('/upload/', '/upload/f_auto,q_auto/')
}

/** Mientras carga, o si el backend no responde, la lista queda vacía y la landing no muestra recompensas. */
export function useClubRewards(): Reward[] {
  const [rewards, setRewards] = useState<Reward[]>([])

  useEffect(() => {
    const controller = new AbortController()
    fetch(`${API_URL}/recompensas/publicas`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: unknown) =>
        setRewards(
          Array.isArray(data)
            ? data.filter(isReward).map((r) => ({ ...r, photoUrl: optimizedPhoto(r.photoUrl) }))
            : [],
        ),
      )
      .catch(() => {
        // Sin backend no se inventa nada: la lista queda vacía
      })
    return () => controller.abort()
  }, [])

  return rewards
}
