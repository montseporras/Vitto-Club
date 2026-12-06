import { useCallback, useEffect, useRef, useState } from 'react'
import { SITE } from '@/config/site'
import { MENU } from '@/data/content'
import { photo } from '@/data/photos'
import { EASE } from '@/lib/animations'
import { twoDigits } from '@/lib/format'
import { useLightbox, zoomProps, type LightboxItem } from '@/lib/lightbox'
import { PhotoFill } from './ui'

/** 04 — La carta: pestañas por categoría, foto fija con fundido y los ítems numerados. */
/** Las fotos de las categorías de la carta, para el visor en grande. */
const MENU_ITEMS: LightboxItem[] = MENU.map((m) => ({ src: photo(m.key).src, caption: m.label }))

export function Menu({ sm }: { sm: boolean }) {
  const openLightbox = useLightbox()
  const [tab, setTab] = useState(0)
  /** Plato con la descripción abierta (en celular se abre tocándolo). */
  const [open, setOpen] = useState<string | null>(null)
  const cat = MENU[tab]

  /** Línea bajo las categorías en celular: qué parte se ve (ancho y posición, de 0 a 1) y si llegó al final. */
  const tabsRef = useRef<HTMLDivElement>(null)
  const [bar, setBar] = useState({ width: 1, left: 0, end: true })
  const measure = useCallback(() => {
    const el = tabsRef.current
    if (!el || el.scrollWidth === 0) return
    const width = el.clientWidth / el.scrollWidth
    const max = el.scrollWidth - el.clientWidth
    const left = max > 0 ? (el.scrollLeft / max) * (1 - width) : 0
    setBar({ width, left, end: el.scrollLeft >= max - 2 })
  }, [])
  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure, sm])

  /** Selector de categorías. En celular va debajo de la foto; en escritorio, arriba (pedido de Denise). */
  const tabList = (
    <div
      ref={tabsRef}
      onScroll={measure}
      role="tablist"
      aria-label="Categorías de la carta"
      className={`no-scrollbar flex gap-2 overflow-x-auto pb-1.5 ${
        sm ? '-mx-4 flex-nowrap px-4 pt-0.5' : 'mt-2 flex-wrap pt-0.5'
      }`}
    >
      {MENU.map((m, i) => {
        const on = i === tab
        return (
          <button
            key={m.label}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => {
              setTab(i)
              setOpen(null)
            }}
            className="flex-none rounded-full px-[18px] py-[11px] text-sm font-semibold whitespace-nowrap hover:-translate-y-0.5 hover:border-terra"
            style={{
              border: `1px solid ${on ? '#A94F27' : '#DCC6B2'}`,
              background: on ? '#A94F27' : '#fff',
              color: on ? '#fff' : '#2B1A10',
              transition: 'background .25s, color .25s, translate .2s, transform .2s',
            }}
          >
            {m.label}
          </button>
        )
      })}
    </div>
  )

  /*
   * En celular, debajo de las categorías va una línea que marca cuánto se ve y por dónde vas, para que se
   * entienda que hay más deslizando (pedido de Denise). El borde derecho se esfuma mientras quede algo
   * por ver.
   */
  const tabs = sm ? (
    <div data-anim="reveal" data-delay="200" className="flex flex-col gap-2.5">
      <div className="relative">
        {tabList}
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 -right-4 bottom-1.5 w-12 bg-[linear-gradient(90deg,rgba(253,245,236,0),#FDF5EC)] transition-opacity duration-300"
          style={{ opacity: bar.end ? 0 : 1 }}
        />
      </div>
      <div aria-hidden className="relative h-[3px] overflow-hidden rounded-full bg-[#EAD9C8]">
        <div
          className="absolute inset-y-0 rounded-full bg-terra"
          style={{ width: `${bar.width * 100}%`, left: `${bar.left * 100}%` }}
        />
      </div>
    </div>
  ) : (
    <div data-anim="reveal" data-delay="200">
      {tabList}
    </div>
  )

  return (
    <section id="carta" className="wrap scroll-mt-[70px] py-[clamp(80px,10vw,140px)]">
      <div className="mb-10 flex flex-col gap-5">
        <span data-anim="reveal" className="kicker">
          04 — La carta
        </span>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 data-anim="reveal" data-delay="100" className="h2">
            Lo de siempre, <span className="text-terra italic">hecho como en casa.</span>
          </h2>
          <div
            data-anim="reveal"
            data-delay="150"
            className={sm ? 'grid w-full grid-cols-2 gap-2 text-center' : 'flex flex-wrap gap-2.5'}
          >
            <a
              href={SITE.menu.digitalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-terra px-3 py-3.5 text-sm font-bold whitespace-nowrap min-[720px]:px-6 min-[720px]:text-[15px] text-white transition-transform duration-200 hover:-translate-y-0.5 hover:bg-terra-dark hover:text-white"
            >
              Carta digital ↗
            </a>
            <a
              href={SITE.menu.takeawayUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-terra px-3 py-[13px] text-sm font-bold whitespace-nowrap min-[720px]:px-6 min-[720px]:text-[15px] text-terra transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#FBEFE2] hover:text-terra-dark"
            >
              Carta para llevar ↗
            </a>
          </div>
        </div>
        {!sm && tabs}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] items-start gap-[clamp(32px,5vw,72px)]">
        {/* En celular: la foto y, debajo, el selector. En escritorio el envoltorio no cuenta (contents). */}
        <div className={sm ? 'flex flex-col gap-4' : 'contents'}>
          <div
            data-anim="zoom"
            className={`cursor-zoom-in overflow-hidden rounded-[28px] bg-placeholder ${sm ? '' : 'top-24'}`}
            {...zoomProps(`Ver foto: ${cat.label}`, () => openLightbox(MENU_ITEMS, tab))}
            // Alto fijo, el de una lista de 5 platos: igual en todas las pestañas (pedido de Denise)
            style={sm ? { position: 'relative', aspectRatio: '4/3.6' } : { position: 'sticky', height: 680 }}
          >
            {MENU.map((m, i) => {
              const on = i === tab
              return (
                <div
                  key={m.label}
                  aria-hidden={!on}
                  className="absolute inset-0"
                  style={{
                    opacity: on ? 1 : 0,
                    transform: `scale(${on ? 1 : 1.08})`,
                    transition: `opacity .7s ease, transform 1.2s ${EASE}`,
                    pointerEvents: on ? 'auto' : 'none',
                  }}
                >
                  <PhotoFill photo={photo(m.key)} alt={m.label} />
                </div>
              )
            })}
            <span className="pointer-events-none absolute bottom-4 left-4 z-[2] rounded-full bg-cream px-4 py-2 font-serif text-[22px] text-ink italic">
              {cat.label}
            </span>
          </div>
          {sm && tabs}
        </div>

        <div className="flex flex-col" role="tabpanel" aria-label={cat.label}>
          <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3.5">
            <h3 className="m-0 font-serif text-[clamp(28px,3vw,42px)] font-medium italic">{cat.label}</h3>
            <span className="text-[13px] text-muted-4">{cat.note}</span>
          </div>
          {cat.items.map(([name, desc], i) => {
            const isOpen = open === name
            return (
              <button
                key={name}
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : name)}
                className="group grid w-full cursor-pointer grid-cols-[32px_1fr_auto] items-baseline gap-x-3 border-0 border-b border-line bg-transparent py-4 text-left text-ink transition-[padding,background] duration-[250ms] hover:bg-[#FBEFE2] sm:grid-cols-[44px_1fr_auto] sm:gap-x-4 sm:py-5 sm:hover:pl-2.5"
                style={{ borderBottomStyle: 'solid' }}
              >
                <span className="text-xs font-bold text-terra">{twoDigits(i + 1)}</span>
                <span className="font-serif text-[21px] leading-[1.2] font-semibold sm:text-2xl">{name}</span>
                <span
                  aria-hidden
                  className={`text-xl leading-none text-terra transition-transform duration-300 group-hover:rotate-45 ${isOpen ? 'rotate-45' : ''}`}
                >
                  +
                </span>
                {/* La descripción se ve al pasar el cursor o al tocar el plato (pedido de Denise) */}
                <span
                  className={`col-start-2 col-end-4 grid transition-[grid-template-rows,opacity] duration-300 group-hover:grid-rows-[1fr] group-hover:opacity-100 ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <span className="overflow-hidden">
                    <span className="justify block pt-1.5 text-[15px] leading-normal text-muted-3">{desc}</span>
                  </span>
                </span>
              </button>
            )
          })}
          <p className="mt-5 mb-0 text-sm leading-[1.6] text-muted-4">
            Acá te mostramos algunos de los platos de la carta. Para verla completa, con sus precios, entrá a la{' '}
            <a
              href={SITE.menu.digitalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline"
            >
              carta digital
            </a>{' '}
            con el botón de arriba. ¿Sos celíaco? Tenemos opciones aptas: consultanos por{' '}
            <a
              href={`https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent('Hola La Vitto, quiero consultar por las opciones aptas para celíacos.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline"
            >
              WhatsApp
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  )
}
