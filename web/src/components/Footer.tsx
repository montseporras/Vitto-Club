import type { MouseEvent } from 'react'
import logoCream from '@/assets/logo-crema.webp'
import { SITE } from '@/config/site'
import { PAYMENT_METHODS } from '@/data/content'
import { EASE } from '@/lib/animations'
import { GiftIcon } from './ui'

const colTitle = 'text-[11px] font-extrabold tracking-[.18em] text-peach uppercase'
const link = 'text-[15px] text-on-dark-1 hover:text-white'

export function Footer({ onContact, onClub }: { onContact: () => void; onClub: () => void }) {
  const run = (fn: () => void) => (e: MouseEvent) => {
    e.preventDefault()
    fn()
  }
  return (
    <footer className="relative overflow-hidden bg-brown-deep text-on-dark-1">
      <div className="wrap flex flex-col gap-[clamp(40px,6vw,64px)] pt-[clamp(56px,8vw,96px)]">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] items-end gap-8 border-b border-[rgba(253,245,236,.14)] pb-[clamp(36px,5vw,56px)]">
          <div data-anim="reveal" className="flex flex-col gap-4">
            <img src={logoCream} alt="La Vitto" className="block h-16 w-auto self-start" />
            <span className="max-w-[16ch] font-serif text-[clamp(30px,3.4vw,46px)] leading-[1.05] font-semibold tracking-[-.01em] text-cream">
              Comida casera, al pie de <span className="text-peach italic">las sierras.</span>
            </span>
          </div>
          <div
            data-anim="reveal"
            data-delay="120"
            className="flex flex-col gap-3.5 rounded-3xl border border-[rgba(253,245,236,.12)] bg-[rgba(253,245,236,.05)] p-5"
          >
            <span className="flex items-center gap-2 text-[11px] font-extrabold tracking-[.18em] text-gold uppercase">
              ✦ Vitto Club
            </span>
            <span className="text-[15px] leading-normal text-on-dark-1">
              Sumá puntos en cada visita y canjealos por recompensas.
            </span>
            <button
              type="button"
              onClick={onClub}
              data-anim="shimmer"
              className="shimmer self-start rounded-full border-0 px-[22px] py-[13px] text-sm font-extrabold"
            >
              Ser miembro →
            </button>
          </div>
        </div>

        {/* min 130px: en celular entran dos columnas por fila */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,130px),1fr))] gap-x-7 gap-y-9">
          <nav aria-label="Explorar" className="flex flex-col gap-3">
            <span className={colTitle}>Explorar</span>
            <a href="#casa" className={link}>La casa</a>
            <a href="#propuestas" className={link}>Propuestas</a>
            <a href="#destacados" className={link}>Platos destacados</a>
            <a href="#carta" className={link}>La carta</a>
            <a href="#galeria" className={link}>Galería</a>
            <a href="#eventos" className={link}>Eventos</a>
          </nav>
          <div className="flex flex-col gap-3">
            <span className={colTitle}>Horarios</span>
            <span className="text-[15px] leading-[1.55]">
              Martes a viernes
              <br />
              9:00–15:00 · 18:30–24:00
            </span>
            <span className="text-[15px] leading-[1.55]">
              Sábado
              <br />
              9:00–24:00
            </span>
            <span className="text-[15px] leading-[1.55]">
              Domingo
              <br />
              12:00–19:30
            </span>
            <span className="text-[15px] text-on-dark-3">Lunes cerrado</span>
          </div>
          <div className="flex flex-col gap-3">
            <span className={colTitle}>Visitanos</span>
            <span className="text-[15px] leading-[1.55]">
              Ruta E-53
              <br />
              La Granja, Córdoba
              <br />
              Argentina
            </span>
            <a href={SITE.mapSearchUrl} target="_blank" rel="noreferrer" className={link}>
              Cómo llegar →
            </a>
          </div>
          <div className="flex flex-col gap-3">
            <span className={colTitle}>Contacto</span>
            <a href="#" onClick={run(onContact)} className={link}>Contactanos por WhatsApp</a>
            <a href={SITE.instagramUrl} target="_blank" rel="noreferrer" className={link}>Instagram</a>
            <a href="#" onClick={run(onClub)} className="text-[15px] font-bold text-gold hover:text-white">
              Vitto Club
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1.5 text-[11px] font-extrabold tracking-[.18em] text-on-dark-3 uppercase">
            Medios de pago
          </span>
          {PAYMENT_METHODS.map((m) => (
            <span key={m} className="rounded-full border border-[rgba(253,245,236,.2)] px-3 py-1.5 text-[13px]">
              {m}
            </span>
          ))}
        </div>
      </div>

      <div aria-hidden="true" className="pointer-events-none mt-[clamp(40px,6vw,64px)] overflow-hidden">
        <div data-anim="marquee" data-dur="45000" className="flex w-max">
          {[0, 1].map((i) => (
            <span
              key={i}
              className="pr-[60px] font-serif text-[clamp(90px,15vw,220px)] leading-[.85] font-bold whitespace-nowrap text-[rgba(242,168,119,.14)]"
            >
              La Vitto ✦ Comidas y Café ✦ La Vitto ✦ Comidas y Café ✦
            </span>
          ))}
        </div>
      </div>

      <div className="border-t border-[rgba(253,245,236,.12)]">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-5 pb-6 text-[13px] text-on-dark-3">
          <span>© 2026 La Vitto Comidas y Café · Todos los derechos reservados</span>
          <a href="#inicio" className="font-semibold text-cream hover:text-peach">Volver arriba ↑</a>
        </div>
      </div>
    </footer>
  )
}

/** Botón flotante del club (solo escritorio): aparece después de bajar 700 px. */
export function FloatingClubButton({ visible, onClub }: { visible: boolean; onClub: () => void }) {
  return (
    <button
      type="button"
      onClick={onClub}
      aria-label="Vitto Club: canjeá recompensas"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className="fixed right-[22px] bottom-[22px] z-[45] flex items-center gap-2.5 rounded-full border-0 bg-brown py-2.5 pr-5 pl-2.5 text-sm font-extrabold text-cream shadow-[0_16px_40px_rgba(43,22,11,.45)] hover:bg-brown-mid"
      style={{
        opacity: visible ? 1 : 0,
        transform: `translateY(${visible ? '0' : '24px'})`,
        pointerEvents: visible ? 'auto' : 'none',
        transition: `opacity .4s, transform .5s ${EASE}, background .2s`,
      }}
    >
      <span data-anim="shimmer" className="shimmer flex h-10 w-10 items-center justify-center rounded-full">
        <GiftIcon size={18} stroke="#fff" />
      </span>
      <span className="flex flex-col items-start leading-[1.1]">
        <span>Vitto Club</span>
        <span className="text-[11px] font-medium text-peach-pale">Canjeá recompensas</span>
      </span>
    </button>
  )
}
