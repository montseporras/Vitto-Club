import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { updateParallax } from './animations'

/** Ancho de la ventana. wide = escritorio (≥ 1080 px); sm = celular (< 720 px). */
export function useViewport() {
  const width = useSyncExternalStore(
    (cb) => {
      window.addEventListener('resize', cb)
      return () => window.removeEventListener('resize', cb)
    },
    () => window.innerWidth,
  )
  return { width, wide: width >= 1080, sm: width < 720 }
}

/** false si el usuario pidió reducir el movimiento. */
export function useMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
}

/** Hora actual, que se renueva cada minuto. */
export function useNow(intervalMs = 60000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

/** Índice que rota cada `ms` entre 0 y length − 1. */
export function useRotatingIndex(length: number, ms: number) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % length), ms)
    return () => clearInterval(id)
  }, [length, ms])
  return index
}

/**
 * Lo que depende del scroll (PROMPT §2): barra de progreso, parallax, header sólido, header que se
 * oculta al bajar y aparece al subir, y el botón flotante del club.
 */
export function usePageScroll(motion: boolean) {
  const progressRef = useRef<HTMLDivElement>(null)
  const [state, setState] = useState({ scrolled: false, showFloat: false, hideHeader: false })

  useEffect(() => {
    let lastY = 0
    let hide = false
    const onScroll = () => {
      const y = window.scrollY
      const h = document.documentElement.scrollHeight - window.innerHeight
      if (progressRef.current) progressRef.current.style.width = `${h > 0 ? (y / h) * 100 : 0}%`
      if (motion) updateParallax()
      const dy = y - lastY
      if (y < 120) hide = false
      else if (dy > 6) hide = true
      else if (dy < -4) hide = false
      if (Math.abs(dy) > 4 || y < 120) lastY = y
      const next = { scrolled: y > 40, showFloat: y > 700, hideHeader: hide }
      setState((s) =>
        s.scrolled === next.scrolled && s.showFloat === next.showFloat && s.hideHeader === next.hideHeader
          ? s
          : next,
      )
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    onScroll()
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [motion])

  return { ...state, progressRef }
}

/** Cierra con Escape mientras `active` sea true. */
export function useEscape(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onEscape()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, onEscape])
}
