import { useEffect, useState } from 'react'
import { SITE } from '@/config/site'
import { GOOGLE_RATING, OPENING_MONTH, REVIEWS } from '@/data/reviews'
import { useMotion } from '@/lib/hooks'

const AUTO_MS = 7000

/** Estrellas de 0 a 5 (admite medias): grises de fondo y doradas encima, recortadas al puntaje. */
export function Stars({ value, size = 18, label }: { value: number; size?: number; label?: string }) {
  return (
    <span
      role="img"
      aria-label={label ?? `${String(value).replace('.', ',')} de 5 estrellas`}
      className="relative inline-block leading-none tracking-[.12em]"
      style={{ fontSize: size }}
    >
      <span aria-hidden="true" className="text-[#DCC6B2]">★★★★★</span>
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-gold"
        style={{ width: `${(value / 5) * 100}%` }}
      >
        ★★★★★
      </span>
    </span>
  )
}

/**
 * Opiniones de Google: el puntaje, un carrusel que cambia solo (se frena al pasar el mouse, al
 * enfocarlo o si la persona pidió menos movimiento) y la aclaración de desde cuándo son nuestras.
 */
export function ReviewsPanel() {
  const motion = useMotion()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const total = REVIEWS.length

  useEffect(() => {
    if (!motion || paused) return
    const id = setInterval(() => setIndex((i) => (i + 1) % total), AUTO_MS)
    return () => clearInterval(id)
  }, [motion, paused, total])

  const go = (dir: number) => setIndex((i) => (i + dir + total) % total)

  return (
    <div className="flex flex-col gap-4">
      <div
        data-anim="reveal"
        data-delay="100"
        className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-brown p-[26px] text-cream"
      >
        <div className="flex items-center gap-4">
          <span className="font-serif text-[56px] leading-none font-semibold">
            {String(GOOGLE_RATING.score).replace('.', ',')}
          </span>
          <span className="flex flex-col gap-1.5">
            <Stars value={GOOGLE_RATING.score} size={22} />
            <span className="text-sm text-on-dark-2">{GOOGLE_RATING.total} opiniones en Google</span>
          </span>
        </div>
        <a
          href={SITE.reviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-bold text-peach-pale hover:text-white"
        >
          Ver en Google ↗
        </a>
      </div>

      <div
        data-anim="reveal"
        data-delay="200"
        role="region"
        aria-roledescription="carrusel"
        aria-label="Opiniones de Google"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="flex flex-col gap-5 rounded-3xl bg-white p-[26px]"
      >
        {/* Todas en la misma celda: el alto es el de la más larga y no salta al cambiar */}
        <div className="grid" aria-live={paused ? 'polite' : 'off'}>
          {REVIEWS.map((r, i) => {
            const on = i === index
            return (
              <figure
                key={r.author}
                aria-hidden={!on}
                className="m-0 flex flex-col gap-4 [grid-area:1/1]"
                style={{
                  opacity: on ? 1 : 0,
                  transform: `translateY(${on ? 0 : 8}px)`,
                  transition: 'opacity .6s ease, transform .6s ease',
                  visibility: on ? 'visible' : 'hidden',
                }}
              >
                <Stars value={r.stars} />
                <blockquote className="m-0 font-serif text-[clamp(18px,1.6vw,21px)] leading-[1.5] text-ink italic">
                  “{r.text}”
                </blockquote>
                <figcaption className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-bold text-ink">{r.author}</span>
                  <span className="text-muted-4">· Google Maps · {r.date}</span>
                </figcaption>
              </figure>
            )
          })}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
          <span className="text-sm font-semibold text-muted-3">
            {index + 1} / {total}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Opinión anterior"
              className="grid h-10 w-10 place-items-center rounded-full border border-[#DCC6B2] bg-white text-ink hover:border-terra"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Opinión siguiente"
              className="grid h-10 w-10 place-items-center rounded-full border border-[#DCC6B2] bg-white text-ink hover:border-terra"
            >
              →
            </button>
          </div>
        </div>
      </div>

      <p data-anim="reveal" data-delay="300" className="m-0 text-sm leading-[1.6] text-muted-3">
        Estas son solo algunas de las opiniones que nos dejaron en Google: hay muchas más. Si las leés en Google
        Maps, tené en cuenta las publicadas desde {OPENING_MONTH}, cuando abrimos La Vitto. Las anteriores son de
        quienes tenían el local antes que nosotros.
      </p>
    </div>
  )
}
