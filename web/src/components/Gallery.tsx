import { useCallback, useEffect, useRef, useState } from 'react'
import { SITE } from '@/config/site'
import { DISHES, GALLERY, STRIP_A, STRIP_B } from '@/data/content'
import { large, photo } from '@/data/photos'
import { EASE } from '@/lib/animations'
import { useEscape, useMotion, useViewport } from '@/lib/hooks'
import { useLightbox, zoomProps, type LightboxItem } from '@/lib/lightbox'
import { twoDigits } from '@/lib/format'
import { PhotoFill } from './ui'

/** Grupos de fotos para el visor en grande: cada carrusel o cinta pasa por sus propias fotos. */
const DISH_ITEMS: LightboxItem[] = DISHES.map((d) => ({ src: photo(d.key).src, video: d.video, caption: d.name }))
const GALLERY_ITEMS: LightboxItem[] = GALLERY.map((g) => ({ src: photo(g.key).src, caption: g.caption }))
const STRIP_ITEMS = [STRIP_A, STRIP_B].map((s) => s.map((p) => ({ src: photo(p.key).src, caption: p.caption })))

/** Atributos de una foto que se abre en grande: clic, Enter o espacio. */
const tileProps = zoomProps

/** Platos destacados: bento de 12 columnas; en celular, un carrusel que pasa solo. */
export function Featured({ sm }: { sm: boolean }) {
  const openLightbox = useLightbox()
  const onOpen = (i: number) => openLightbox(DISH_ITEMS, i)
  return (
    <section id="destacados" className="scroll-mt-[70px] bg-brown text-cream">
      <div className="wrap py-[clamp(80px,10vw,140px)]">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-5">
            <span data-anim="reveal" className="kicker text-peach">
              05 — Platos destacados
            </span>
            <h2 data-anim="reveal" data-delay="100" className="h2">
              Los que más <span className="text-peach italic">se piden.</span>
            </h2>
          </div>
          <p data-anim="reveal" data-delay="200" className="m-0 max-w-[38ch] text-base leading-[1.6] text-on-dark-2">
            Una selección de la cocina de La Vitto. Preguntá por la sugerencia del día.
          </p>
        </div>
        {sm ? (
          <FeaturedCarousel onOpen={onOpen} />
        ) : (
          <div className="grid auto-rows-[clamp(150px,15vw,220px)] grid-flow-dense grid-cols-12 gap-4">
            {DISHES.map((d, i) => (
              <article
                key={d.name}
                data-anim="reveal"
                data-delay={i * 90}
                className="relative cursor-zoom-in overflow-hidden rounded-3xl bg-brown-mid hover:shadow-[0_30px_60px_rgba(0,0,0,.45)]"
                style={{ gridColumn: `span ${d.span[0]}`, gridRow: `span ${d.span[1]}` }}
                {...tileProps(`Ver foto: ${d.name}`, () => onOpen(i))}
              >
                <DishCard dish={d} big={i === 0} />
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

/** Foto (o video) del plato con su categoría, nombre y descripción encima. */
function DishCard({ dish, big }: { dish: (typeof DISHES)[number]; big: boolean }) {
  const motion = useMotion()
  return (
    <>
      {dish.video && motion ? (
        <video
          src={dish.video.src}
          poster={dish.video.poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={dish.name}
          className="absolute inset-0 block h-full w-full bg-placeholder object-cover"
        />
      ) : (
        <PhotoFill photo={dish.video ? { src: dish.video.poster } : photo(dish.key)} alt={dish.name} />
      )}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(20,9,3,0)_45%,rgba(20,9,3,.85)_100%)]" />
      <div className="pointer-events-none absolute right-[22px] bottom-5 left-[22px] flex flex-col gap-1.5">
        <span className="text-[11px] font-extrabold tracking-[.16em] text-peach-pale uppercase">{dish.category}</span>
        <h3
          className="m-0 font-serif leading-[1.05] font-semibold"
          style={{ fontSize: big ? 'clamp(32px,3.6vw,52px)' : '26px' }}
        >
          {dish.name}
        </h3>
        <span className="justify max-w-[42ch] text-sm leading-[1.45] text-on-dark-1">{dish.description}</span>
      </div>
    </>
  )
}

/** Cada cuánto pasa solo el carrusel de destacados (celular). */
const FEATURED_AUTO_MS = 5000

/**
 * Destacados en celular (pedido de Denise): un plato por vez, que pasa solo cada 5 segundos y vuelve al
 * primero al final. Se frena mientras la persona lo toca, y si pidió menos movimiento. También se desliza
 * con el dedo o tocando los puntos. Tocar la foto la abre en grande, como en escritorio.
 */
function FeaturedCarousel({ onOpen }: { onOpen: (i: number) => void }) {
  const rail = useRef<HTMLDivElement>(null)
  const motion = useMotion()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const total = DISHES.length

  const goTo = (i: number) => {
    const el = rail.current
    if (!el) return
    const target = (i + total) % total
    setIndex(target)
    el.scrollTo({ left: target * el.clientWidth, behavior: 'smooth' })
  }

  useEffect(() => {
    if (!motion || paused) return
    const id = setInterval(() => {
      const el = rail.current
      if (!el || el.clientWidth === 0) return
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % total
      setIndex(next)
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
    }, FEATURED_AUTO_MS)
    return () => clearInterval(id)
  }, [motion, paused, total])

  const onScroll = () => {
    const el = rail.current
    if (el && el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth))
  }

  return (
    <div
      data-anim="reveal"
      className="flex flex-col gap-4"
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        ref={rail}
        onScroll={onScroll}
        role="region"
        aria-roledescription="carrusel"
        aria-label="Platos destacados"
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-3xl"
      >
        {DISHES.map((d, i) => (
          <article
            key={d.name}
            aria-roledescription="plato"
            className="relative aspect-[4/4.6] flex-[0_0_100%] cursor-zoom-in snap-start snap-always overflow-hidden bg-brown-mid"
            {...tileProps(`Ver foto: ${d.name}`, () => onOpen(i))}
          >
            <DishCard dish={d} big={false} />
          </article>
        ))}
      </div>
      <div className="flex items-center justify-center gap-2">
        {DISHES.map((d, i) => (
          <button
            key={d.name}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Ver ${d.name}`}
            aria-current={i === index}
            className="h-2 rounded-full border-0 p-0 transition-[width,background] duration-300"
            style={{ width: i === index ? 26 : 8, background: i === index ? '#F2A877' : 'rgba(253,245,236,.3)' }}
          />
        ))}
      </div>
    </div>
  )
}

/** Cada cuánto pasa sola la foto del carrusel de la galería. */
const GALLERY_AUTO_MS = 5000

const arrowBtn =
  'grid h-[46px] w-[46px] place-items-center rounded-full border border-[#DCC6B2] bg-white text-lg text-ink transition-transform duration-200 hover:-translate-y-0.5 hover:border-terra'

/**
 * Galería "Así se vive La Vitto": un carrusel de fotos de la comunidad, de a una por vez, que pasa sola
 * cada 5 segundos (pedido de Denise), con puntos y flechas como el de eventos. Cada foto se ve entera,
 * vertical u horizontal (ver GalleryCarousel). Tocarla la abre en grande. Se frena mientras la persona lo
 * usa y si pidió menos movimiento. En compu (desde 1080 px) la pantalla se divide en dos: los textos y el
 * link a Instagram a la izquierda y el carrusel al costado; más angosto, el carrusel va debajo.
 */
export function Gallery() {
  const openLightbox = useLightbox()
  const { wide } = useViewport()
  const onOpen = (i: number) => openLightbox(GALLERY_ITEMS, i)
  const texts = (
    <>
      <span data-anim="reveal" className="kicker">
        06 — Comunidad La Vitto
      </span>
      <h2 data-anim="reveal" data-delay="100" className="h2">
        Así se vive <span className="text-terra italic">La Vitto.</span>
      </h2>
      <p data-anim="reveal" data-delay="150" className="m-0 text-lg text-pretty text-muted-2">
        Ellos ya nos visitaron. <strong className="text-ink">¿Y vos, qué estás esperando para conocernos?</strong>
      </p>
      <p data-anim="reveal" data-delay="200" className="m-0 text-[15px] leading-[1.6] text-pretty text-muted-3">
        Estas son algunas fotos de la comunidad La Vitto y de nuestro equipo. Nos encanta sacarles fotos: casi todas las
        subimos a Instagram, así que si querés verlas completas, pasá por ahí. ¡Y cuando vengas, etiquetanos!
      </p>
    </>
  )
  return (
    <section id="galeria" className="wrap scroll-mt-[70px] pt-[clamp(80px,10vw,140px)] pb-10">
      {wide ? (
        <div className="grid grid-cols-2 items-center gap-[clamp(40px,5vw,80px)]">
          <div className="flex flex-col gap-5">
            {texts}
            <div className="flex">
              <InstagramLink />
            </div>
          </div>
          <GalleryCarousel onOpen={onOpen} />
        </div>
      ) : (
        <>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
            <div className="flex max-w-[640px] flex-col gap-5">{texts}</div>
            <InstagramLink />
          </div>
          <GalleryCarousel onOpen={onOpen} />
        </>
      )}
    </section>
  )
}

/** Alto máximo del marco del carrusel de la galería en escritorio: entre 420 y 640 px (64 % del alto). */
const galleryFrameMaxH = () => Math.min(640, Math.max(420, window.innerHeight * 0.64))

/**
 * En celular, una foto por vez a todo el ancho, que se desliza con el dedo; lo que sobra del marco lo
 * llena la misma foto, desenfocada. En escritorio (pedido de Denise), el marco toma la forma de cada
 * foto: el marco se acomoda, con una transición, cada vez que cambia la foto.
 */
function GalleryCarousel({ onOpen }: { onOpen: (i: number) => void }) {
  const rail = useRef<HTMLDivElement>(null)
  const motion = useMotion()
  const { sm } = useViewport()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const total = GALLERY.length

  // La foto que se ve ahora. En celular sale de dónde quedó el desplazamiento (con el dedo puede cambiar)
  const current = () => {
    const el = rail.current
    return sm && el && el.clientWidth > 0 ? Math.round(el.scrollLeft / el.clientWidth) : index
  }
  const goTo = (i: number) => {
    const target = (i + total) % total
    setIndex(target)
    const el = rail.current
    if (sm && el) el.scrollTo({ left: target * el.clientWidth, behavior: 'smooth' })
  }
  const step = (dir: number) => goTo(current() + dir)

  useEffect(() => {
    if (!motion || paused) return
    const id = setInterval(() => {
      const el = rail.current
      if (!sm) {
        setIndex((i) => (i + 1) % total)
        return
      }
      if (!el || el.clientWidth === 0) return
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % total
      setIndex(next)
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
    }, GALLERY_AUTO_MS)
    return () => clearInterval(id)
  }, [motion, paused, total, sm])

  const shown = GALLERY[index]

  // Escritorio: el marco tiene la forma de la foto. Usa el alto máximo y, si así no entra a lo ancho de
  // su lugar (por ejemplo, una foto horizontal en la columna de la derecha), se achica entero, sin recortar.
  const box = useRef<HTMLDivElement>(null)
  const [boxW, setBoxW] = useState(0)
  useEffect(() => {
    const el = box.current
    if (sm || !el) return
    const measure = () => setBoxW(el.clientWidth)
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    const first = setTimeout(measure, 0)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      clearTimeout(first)
    }
  }, [sm])
  const maxH = galleryFrameMaxH()
  const frameW = Math.min(boxW || Infinity, maxH * shown.ratio)
  const frame = { w: Math.round(frameW), h: Math.round(frameW / shown.ratio) }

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
      {sm ? (
        <div
          ref={rail}
          onScroll={() => setIndex(current())}
          role="region"
          aria-roledescription="carrusel"
          aria-label="Fotos de la comunidad La Vitto"
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[28px]"
        >
          {GALLERY.map((g, i) => (
            <figure
              key={g.key}
              aria-roledescription="foto"
              className="relative m-0 aspect-[4/5] flex-[0_0_100%] cursor-zoom-in snap-start snap-always overflow-hidden bg-brown"
              {...tileProps(`Ver foto ${i + 1} de ${total}: ${g.caption}`, () => onOpen(i))}
            >
              {/* Fondo: la misma foto desenfocada, para que la foto entera no quede con bandas vacías */}
              <img
                src={photo(g.key).src}
                alt=""
                aria-hidden
                loading="lazy"
                className="absolute inset-0 block h-full w-full scale-110 object-cover opacity-60 blur-2xl"
              />
              <img
                src={photo(g.key).src}
                alt={g.caption}
                loading="lazy"
                className="relative block h-full w-full object-contain"
              />
            </figure>
          ))}
        </div>
      ) : (
        <div
          ref={box}
          role="region"
          aria-roledescription="carrusel"
          aria-label="Fotos de la comunidad La Vitto"
          className="flex justify-center"
        >
          <figure
            className="relative m-0 cursor-zoom-in overflow-hidden rounded-[28px] bg-placeholder"
            style={{ width: frame.w, height: frame.h, transition: `width .6s ${EASE}, height .6s ${EASE}` }}
            {...tileProps(`Ver foto ${index + 1} de ${total}: ${shown.caption}`, () => onOpen(index))}
          >
            {GALLERY.map((g, i) => (
              <img
                key={g.key}
                src={photo(g.key).src}
                alt={i === index ? g.caption : ''}
                aria-hidden={i !== index || undefined}
                className="absolute inset-0 block h-full w-full object-cover"
                style={{ opacity: i === index ? 1 : 0, transition: 'opacity .6s ease' }}
              />
            ))}
          </figure>
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2" aria-hidden="true">
          {GALLERY.map((g, i) => (
            <button
              key={g.key}
              type="button"
              tabIndex={-1}
              onClick={() => goTo(i)}
              className="h-2 rounded-full border-0 p-0 transition-[width,background] duration-300"
              style={{ width: i === index ? 26 : 8, background: i === index ? '#A94F27' : '#DCC6B2' }}
            />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold whitespace-nowrap text-muted-3" aria-live={paused ? 'polite' : 'off'}>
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

function InstagramLink() {
  return (
    <a
      data-anim="reveal"
      data-delay="150"
      href={SITE.instagramUrl}
      target="_blank"
      rel="noreferrer"
      className="border-b-2 border-terra pb-1 text-[15px] font-bold"
    >
      Seguinos en Instagram →
    </a>
  )
}

/**
 * Visor de fotos a pantalla completa, con navegación circular por las fotos del grupo que se abrió. Si
 * el grupo tiene una sola foto, no lleva flechas. Solo se ve la foto, sin texto (pedido de Denise): la
 * descripción queda como texto alternativo, para lectores de pantalla o si la foto no carga.
 */
export function Lightbox({
  items,
  index,
  onClose,
  onStep,
}: {
  items: LightboxItem[]
  index: number
  onClose: () => void
  onStep: (n: number) => void
}) {
  const item = items[index]
  const several = items.length > 1
  const closeRef = useRef<HTMLButtonElement>(null)
  useEscape(true, onClose)
  const onKey = useCallback(
    (e: globalThis.KeyboardEvent) => {
      if (e.key === 'ArrowLeft') onStep(-1)
      if (e.key === 'ArrowRight') onStep(1)
    },
    [onStep],
  )
  useEffect(() => {
    closeRef.current?.focus()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onKey])

  const arrow =
    'absolute top-1/2 h-[52px] w-[52px] -translate-y-1/2 rounded-full border border-[rgba(253,245,236,.35)] bg-[rgba(20,9,3,.4)] text-xl text-cream'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.caption}
      onClick={onClose}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[rgba(20,9,3,.92)] p-[clamp(16px,4vw,64px)]"
    >
      {several && (
        <button
          type="button"
          aria-label="Anterior"
          className={`${arrow} left-[18px]`}
          onClick={(e) => {
            e.stopPropagation()
            onStep(-1)
          }}
        >
          ←
        </button>
      )}
      <figure onClick={(e) => e.stopPropagation()} className="m-0 flex w-full max-w-[1100px] flex-col gap-3.5">
        {item.video ? (
          <video
            key={item.video.src}
            src={item.video.src}
            poster={item.video.poster}
            autoPlay
            muted
            loop
            playsInline
            controls
            aria-label={item.caption}
            className="block max-h-[78vh] w-full rounded-2xl object-contain"
          />
        ) : (
          <img
            src={large(item.src)}
            alt={item.caption}
            className="block max-h-[78vh] w-full rounded-2xl object-contain"
          />
        )}
      </figure>
      {several && (
        <button
          type="button"
          aria-label="Siguiente"
          className={`${arrow} right-[18px]`}
          onClick={(e) => {
            e.stopPropagation()
            onStep(1)
          }}
        >
          →
        </button>
      )}
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        className="absolute top-[18px] right-[18px] rounded-full border-0 bg-[rgba(253,245,236,.14)] px-4 py-[9px] text-[13px] font-semibold text-cream"
      >
        Cerrar ✕
      </button>
    </div>
  )
}

/**
 * Dos cintas de fotos de la comunidad que pasan solas en sentidos opuestos (60 s y 70 s). Todas las fotos
 * de una cinta tienen el mismo alto y el ancho sale de su forma, así que se ven enteras.
 */
export function GalleryStrip() {
  const openLightbox = useLightbox()
  const strips = [
    { photos: STRIP_A, items: STRIP_ITEMS[0], dur: '60000', dir: undefined },
    { photos: STRIP_B, items: STRIP_ITEMS[1], dur: '70000', dir: 'rev' },
  ]
  return (
    <section aria-label="Más fotos de la comunidad La Vitto" className="overflow-hidden pb-[clamp(80px,10vw,140px)]">
      <div className="flex flex-col gap-4">
        {strips.map((s) => (
          <div key={s.dur} data-anim="marquee" data-dur={s.dur} data-dir={s.dir} className="flex w-max">
            {/*
             * Dos veces seguidas para que la vuelta no tenga corte; el margen va en cada foto por lo mismo.
             * Tocar una foto la abre en grande y se pasa por las de esa cinta; la copia no se lee ni se enfoca.
             */}
            {[...s.photos, ...s.photos].map((p, i) => {
              const copy = i >= s.photos.length
              const n = i % s.photos.length
              return (
                <div
                  key={i}
                  aria-hidden={copy || undefined}
                  className="relative mr-4 h-[clamp(200px,20vw,280px)] flex-none cursor-zoom-in overflow-hidden rounded-[22px] bg-placeholder"
                  style={{ aspectRatio: p.ratio }}
                  {...tileProps(`Ver foto: ${p.caption}`, () => openLightbox(s.items, n))}
                  tabIndex={copy ? -1 : 0}
                >
                  <PhotoFill photo={photo(p.key)} alt={copy ? '' : p.caption} />
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </section>
  )
}

/** 07 — Espacios: el salón y la galería. */
export function Spaces() {
  const spaces = [
    {
      key: 'salon' as const,
      name: 'El salón',
      tag: 'Interior',
      text: 'La estructura original del edificio. Pequeño y acogedor, ideal para el frío serrano y para disfrutar de una comida en familia o compartir una charla. Climatizado para que estés cómodo en cualquier época del año.',
    },
    {
      key: 'galeria' as const,
      name: 'La galería',
      tag: 'Exterior cerrado',
      text: 'Un espacio más distendido, ideal para reunirte con amigos, compartir una buena comida y disfrutar de esos encuentros que se hacen más lindos alrededor de una mesa. La galería es un espacio libre de humo. Para quienes deseen fumar, contamos con un sector de mesas al aire libre.',
    },
  ]
  const openLightbox = useLightbox()
  const items: LightboxItem[] = spaces.map((s) => ({ src: photo(s.key).src, caption: s.name }))
  const rail = useRef<HTMLDivElement>(null)
  /** Lleva la fila de celular al espacio i (las flechas). */
  const goTo = (i: number) => {
    const el = rail.current
    const card = el?.children[i]
    if (!el || !card) return
    el.scrollTo({
      left: card.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft,
      behavior: 'smooth',
    })
  }
  const arrow =
    'absolute top-1/2 z-[2] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-cream text-xl text-ink shadow-[0_6px_18px_rgba(20,9,3,.3)] min-[720px]:hidden'
  return (
    <section id="espacios" className="wrap scroll-mt-[70px] pb-[clamp(80px,10vw,140px)]">
      <div className="mb-10 flex flex-col gap-5">
        <span data-anim="reveal" className="kicker">
          07 — Espacios
        </span>
        <h2 data-anim="reveal" data-delay="100" className="h2">
          Dos salones, <span className="text-terra italic">una misma mesa.</span>
        </h2>
      </div>
      {/* En celular, un espacio por vez a todo el ancho, con flechas para pasar al otro (pedido de Denise) */}
      <div ref={rail} className="rail-sm rail-full grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-5">
        {spaces.map((s, i) => (
          <figure
            key={s.name}
            data-anim="reveal"
            data-delay={i * 150}
            className="rail-item m-0 flex flex-col gap-[18px]"
          >
            {/* Tocar la foto la abre en grande; las flechas de celular siguen pasando de espacio */}
            <div
              data-anim="zoom"
              data-delay={i * 150}
              className="relative aspect-[3/2] cursor-zoom-in overflow-hidden rounded-[28px]"
              {...tileProps(`Ver foto: ${s.name}`, () => openLightbox(items, i))}
            >
              <PhotoFill photo={photo(s.key)} alt={s.name} />
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => goTo(i - 1)}
                  aria-label={`Ver ${spaces[i - 1].name}`}
                  className={`${arrow} left-3`}
                >
                  ←
                </button>
              )}
              {i < spaces.length - 1 && (
                <button
                  type="button"
                  onClick={() => goTo(i + 1)}
                  aria-label={`Ver ${spaces[i + 1].name}`}
                  className={`${arrow} right-3`}
                >
                  →
                </button>
              )}
            </div>
            <figcaption className="grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-1.5">
              <span className="font-serif text-[28px] font-semibold">{s.name}</span>
              <span className="justify-self-end text-[13px] font-bold tracking-[.14em] text-terra uppercase">
                {s.tag}
              </span>
              <span className="justify col-span-full max-w-[60ch] text-base leading-[1.55] text-muted-2">{s.text}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
