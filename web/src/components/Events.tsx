import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { SITE } from '@/config/site'
import { EVENT_FORMATS, EVENT_HELP, EVENT_PHOTOS, EVENT_TYPES } from '@/data/content'
import { photo } from '@/data/photos'
import { twoDigits } from '@/lib/format'
import { useMotion } from '@/lib/hooks'
import { useLightbox, zoomProps, type LightboxItem } from '@/lib/lightbox'
import { Sheet } from './Modals'
import { PhotoFill } from './ui'

const EVENT_MESSAGE = 'Hola La Vitto, quiero consultar por un evento.'
/** Cada cuánto pasa sola la foto de la galería. */
const AUTO_MS = 5000

const arrowBtn =
  'grid h-[46px] w-[46px] place-items-center rounded-full border border-[#DCC6B2] bg-white text-lg text-ink transition-transform duration-200 hover:-translate-y-0.5 hover:border-terra'

const subtitle = 'm-0 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.15] font-semibold'

/** 08 — Eventos: qué se festeja, las propuestas, en qué ayudamos y una galería que pasa sola. */
export function Events({ sm }: { sm: boolean }) {
  /** En celular, las propuestas se ven en una ventana (pedido de Denise). */
  const [formatsOpen, setFormatsOpen] = useState(false)
  const celebrations = EVENT_TYPES.map((t) => t.toLowerCase()).join(', ')
  return (
    <section id="eventos" className="scroll-mt-[70px] bg-sand">
      <div className="wrap grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-start gap-[clamp(40px,6vw,96px)] py-[clamp(80px,10vw,140px)]">
        <div className="flex flex-col gap-7">
          <span data-anim="reveal" className="kicker">
            08 — Eventos en La Vitto
          </span>
          <h2 data-anim="reveal" data-delay="100" className="h2 text-balance">
            Hay momentos que <span className="text-terra italic">merecen celebrarse.</span>
          </h2>
          <p
            data-anim="reveal"
            data-delay="200"
            className="m-0 max-w-[52ch] text-[17px] leading-[1.6] text-pretty text-muted-2"
          >
            En La Vitto nos encanta ser parte de esos encuentros especiales. Te acompañamos para que puedas disfrutar de
            tu celebración, compartiendo buena comida y lindos momentos con quienes más querés.
          </p>

          {/* Las celebraciones, en un solo recuadro cobrizo (pedido de Denise) */}
          <p
            data-anim="reveal"
            data-delay="250"
            className="m-0 rounded-3xl bg-terra px-6 py-5 text-[17px] leading-[1.6] text-pretty text-white"
          >
            Algunas de las celebraciones que podés venir a hacer son: {celebrations} y mucho más.
          </p>

          <div data-anim="reveal" data-delay="300" className="mt-4 flex flex-col gap-3">
            <h3 className={subtitle}>Propuestas para compartir</h3>
            <p className="m-0 max-w-[52ch] text-base leading-[1.6] text-pretty text-muted-2">
              Cada encuentro es diferente, por eso contamos con distintas opciones para que encuentres la que mejor se
              adapte a tu celebración.
            </p>
            {sm ? (
              <button
                type="button"
                onClick={() => setFormatsOpen(true)}
                className="mt-1 self-start rounded-full border border-terra bg-transparent px-6 py-3.5 text-[15px] font-bold text-terra hover:bg-[#FBEFE2]"
              >
                Descubrí nuestras opciones →
              </button>
            ) : (
              <FormatList />
            )}
          </div>

          <div data-anim="reveal" data-delay="300" className="mt-4 flex flex-col gap-3">
            <h3 className={subtitle}>Nos encanta acompañarte en cada detalle.</h3>
            <p className="m-0 max-w-[52ch] text-base leading-[1.6] text-pretty text-muted-2">
              Queremos que disfrutes de tu celebración tanto como tus invitados. Por eso, podemos ayudarte con:
            </p>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {EVENT_HELP.map((h) => (
                <li key={h} className="flex gap-3 text-[15px] leading-normal text-muted-1">
                  <span className="font-extrabold text-terra" aria-hidden="true">
                    ✓
                  </span>
                  {h}
                </li>
              ))}
            </ul>
          </div>

          <div
            data-anim="reveal"
            data-delay="300"
            className="mt-4 flex flex-col gap-4 rounded-[28px] bg-brown p-[clamp(24px,3vw,34px)] text-cream"
          >
            <h3 className="m-0 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.15] font-semibold">
              ¿Estás pensando en celebrar <span className="text-peach italic">algo especial?</span>
            </h3>
            <p className="m-0 text-base leading-[1.6] text-pretty text-on-dark-1">
              Nos encantaría ser parte de ese momento. Contanos qué tenés en mente, cuántas personas te acompañarán y
              qué tipo de celebración estás organizando. ¡Juntos podemos encontrar la propuesta ideal!
            </p>
            <a
              href={`https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(EVENT_MESSAGE)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="self-start rounded-full bg-terra px-7 py-4 text-base font-bold text-white transition-transform duration-200 hover:-translate-y-0.5 hover:bg-terra-dark hover:text-white"
            >
              Consultar por tu evento ↗
            </a>
          </div>
        </div>

        <div className="top-24 min-[900px]:sticky">
          <EventsCarousel />
        </div>
      </div>
      {formatsOpen && <FormatsModal onClose={() => setFormatsOpen(false)} />}
    </section>
  )
}

/** Las propuestas para eventos: cada una muestra su descripción al pasar el cursor o al tocarla. */
function FormatList() {
  const [openFormat, setOpenFormat] = useState<string | null>(null)
  return (
    <div className="mt-1 flex flex-col">
      {EVENT_FORMATS.map((f, i) => {
        const isOpen = openFormat === f.title
        return (
          <button
            key={f.title}
            type="button"
            aria-expanded={isOpen}
            onClick={() => setOpenFormat(isOpen ? null : f.title)}
            className="group grid w-full cursor-pointer grid-cols-[32px_1fr_auto] items-baseline gap-x-3 border-0 border-b border-line bg-transparent py-4 text-left text-ink first:border-t sm:grid-cols-[44px_1fr_auto] sm:gap-x-4"
            style={{ borderBottomStyle: 'solid' }}
          >
            <span className="text-xs font-bold text-terra">{twoDigits(i + 1)}</span>
            <span className="font-serif text-[22px] leading-[1.2] font-semibold">{f.title}</span>
            <span
              aria-hidden
              className={`text-xl leading-none text-terra transition-transform duration-300 group-hover:rotate-45 ${isOpen ? 'rotate-45' : ''}`}
            >
              +
            </span>
            {/* Como en la carta: la descripción se ve al pasar el cursor o al tocar */}
            <span
              className={`col-start-2 col-end-4 grid transition-[grid-template-rows,opacity] duration-300 group-hover:grid-rows-[1fr] group-hover:opacity-100 ${
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <span className="overflow-hidden">
                <span className="justify block pt-1 text-[15px] leading-normal text-pretty text-muted-3">{f.body}</span>
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Ventana del celular con las propuestas para eventos. */
function FormatsModal({ onClose }: { onClose: () => void }) {
  return (
    <Sheet
      sm
      label="Propuestas para compartir"
      width={480}
      backdrop="rgba(43,22,11,.6)"
      blur={6}
      onClose={onClose}
      className="bg-cream text-ink shadow-[0_40px_90px_rgba(43,22,11,.45)]"
    >
      <div className="flex flex-col gap-4 px-6 pt-6 pb-8">
        <div className="flex items-center justify-between gap-4">
          <h3 className={subtitle}>Propuestas para compartir</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex-none rounded-full border border-line-2 bg-white px-3.5 py-[7px] text-[13px] font-semibold text-ink"
          >
            Cerrar ✕
          </button>
        </div>
        <span className="text-sm text-muted-3">Tocá cada una para conocerla.</span>
        <FormatList />
      </div>
    </Sheet>
  )
}

/**
 * Galería de eventos: una foto por vez que pasa sola cada 5 segundos y vuelve a la primera al final. Se
 * frena mientras la persona la toca, la enfoca o pasa el mouse, y si pidió menos movimiento. También se
 * desliza con el dedo, con las flechas o con el teclado.
 */
/** Las fotos de eventos para el visor en grande. */
const EVENT_ITEMS: LightboxItem[] = EVENT_PHOTOS.map((p) => ({ src: photo(p.key).src, caption: p.caption }))

function EventsCarousel() {
  const openLightbox = useLightbox()
  const rail = useRef<HTMLDivElement>(null)
  const motion = useMotion()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const total = EVENT_PHOTOS.length

  // La foto que se ve ahora, según dónde quedó el desplazamiento (con el dedo puede haber cambiado)
  const current = () => {
    const el = rail.current
    return el && el.clientWidth > 0 ? Math.round(el.scrollLeft / el.clientWidth) : index
  }

  const goTo = (i: number) => {
    const el = rail.current
    if (!el) return
    const target = (i + total) % total
    setIndex(target)
    el.scrollTo({ left: target * el.clientWidth, behavior: 'smooth' })
  }
  const step = (dir: number) => goTo(current() + dir)

  useEffect(() => {
    if (!motion || paused) return
    const id = setInterval(() => {
      const el = rail.current
      if (!el || el.clientWidth === 0) return
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % total
      setIndex(next)
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
    }, AUTO_MS)
    return () => clearInterval(id)
  }, [motion, paused, total])

  const onScroll = () => setIndex(current())

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      step(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      step(-1)
    }
  }

  return (
    <div
      data-anim="reveal"
      data-delay="150"
      className="flex flex-col gap-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div
        ref={rail}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        tabIndex={0}
        role="region"
        aria-roledescription="carrusel"
        aria-label="Fotos de eventos"
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[28px] focus-visible:outline-offset-4"
      >
        {EVENT_PHOTOS.map((p, i) => (
          <figure
            key={`${p.key}-${i}`}
            aria-roledescription="foto"
            className="relative m-0 aspect-[4/4.4] flex-[0_0_100%] cursor-zoom-in snap-start snap-always"
            {...zoomProps(`Ver foto ${i + 1} de ${total}: ${p.caption}`, () => openLightbox(EVENT_ITEMS, i))}
          >
            <PhotoFill photo={photo(p.key)} alt={p.caption} />
          </figure>
        ))}
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2" aria-hidden="true">
          {EVENT_PHOTOS.map((p, i) => (
            <button
              key={`${p.key}-${i}`}
              type="button"
              tabIndex={-1}
              onClick={() => goTo(i)}
              className="h-2 rounded-full border-0 p-0 transition-[width,background] duration-300"
              style={{ width: i === index ? 26 : 8, background: i === index ? '#A94F27' : '#DCC6B2' }}
            />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-muted-3" aria-live={paused ? 'polite' : 'off'}>
            {twoDigits(index + 1)} / {twoDigits(total)}
          </span>
          <button type="button" onClick={() => step(-1)} aria-label="Foto anterior" className={arrowBtn}>
            ←
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Foto siguiente" className={arrowBtn}>
            →
          </button>
        </div>
      </div>
    </div>
  )
}
