import logoCream from '@/assets/logo-crema.webp'
import logoTerra from '@/assets/logo-terracota.webp'
import { SITE } from '@/config/site'
import { MOBILE_NAV, NAV_LINKS } from '@/data/content'
import { thumb } from '@/data/photos'
import type { Reward } from '@/data/rewards'
import { EASE } from '@/lib/animations'
import { STATUS_DOT, type OpenStatus } from '@/lib/schedule'
import { twoDigits } from '@/lib/format'
import { GiftIcon, RewardPhoto } from './ui'

type HeaderProps = {
  /** Fondo crema con blur (al bajar o con el menú abierto). */
  solid: boolean
  hidden: boolean
  wide: boolean
  navOpen: boolean
  status: OpenStatus
  /** La recompensa real del momento; null = no hay ninguna y no se nombra ni se enlaza la sección */
  heroReward: Reward | null
  onToggleNav: () => void
  onCloseNav: () => void
  onReserve: () => void
  onClub: () => void
}

export function Header({
  solid,
  hidden,
  wide,
  navOpen,
  status,
  heroReward,
  onToggleNav,
  onCloseNav,
  onReserve,
  onClub,
}: HeaderProps) {
  const ink = solid ? '#2B1A10' : '#FDF5EC'
  return (
    <header
      className="fixed inset-x-0 top-0 z-50"
      style={{
        background: solid ? 'rgba(253,245,236,.92)' : 'transparent',
        borderBottom: `1px solid ${solid ? '#EBD9C6' : 'transparent'}`,
        backdropFilter: solid ? 'blur(12px)' : 'none',
        WebkitBackdropFilter: solid ? 'blur(12px)' : 'none',
        transform: `translateY(${hidden ? '-110%' : '0'})`,
        transition: `background .35s ease, border-color .35s ease, transform .45s ${EASE}`,
      }}
    >
      <div className="wrap flex items-center justify-between gap-5 py-3">
        <a href="#inicio" className="flex items-center gap-3" style={{ color: ink }}>
          <img src={solid ? logoTerra : logoCream} alt="" className="block h-[38px] w-auto" />
          <span className="flex flex-col leading-none">
            <span className="font-serif text-[22px] font-bold">La Vitto</span>
            <span className="mt-1 text-[10px] font-semibold tracking-[.18em] uppercase opacity-80">Comidas y Café</span>
          </span>
        </a>

        {wide && (
          <nav aria-label="Secciones" className="flex items-center gap-[26px] text-sm font-medium">
            {NAV_LINKS.filter((l) => heroReward || l.href !== '#recompensas').map((l) => (
              <a key={l.href} href={l.href} style={{ color: ink }}>
                {l.label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          {wide && (
            <>
              <button
                type="button"
                onClick={onReserve}
                className="rounded-full bg-transparent px-[18px] py-2.5 text-sm font-semibold hover:bg-[rgba(169,79,39,.12)]"
                style={{ color: ink, border: `1px solid ${ink}` }}
              >
                Reservar
              </button>
              <button
                type="button"
                onClick={onClub}
                data-anim="shimmer"
                className="shimmer relative flex items-center gap-[9px] rounded-full border-0 py-[11px] pr-5 pl-3.5 text-sm font-extrabold tracking-[.01em] shadow-[0_8px_24px_rgba(169,79,39,.45)] hover:shadow-[0_10px_30px_rgba(232,145,63,.6)]"
              >
                <span
                  data-anim="wiggle"
                  className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-white/[.22]"
                >
                  <GiftIcon />
                </span>
                Vitto Club
                <span className="absolute -top-0.5 -right-0.5 h-[13px] w-[13px]">
                  <span data-anim="pulse" className="absolute inset-0 rounded-full bg-gold" />
                  <span className="absolute inset-0 rounded-full border-2 border-white bg-gold" />
                </span>
              </button>
            </>
          )}
          {!wide && (
            <button
              type="button"
              onClick={onToggleNav}
              aria-label={navOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={navOpen}
              className="h-[42px] w-[42px] rounded-full bg-transparent text-sm font-semibold"
              style={{ color: ink, border: `1px solid ${ink}` }}
            >
              {navOpen ? '✕' : '☰'}
            </button>
          )}
        </div>
      </div>

      {!wide && navOpen && (
        <nav
          aria-label="Menú"
          // Los bloques no se achican: el menú se desplaza si no entra (antes la tarjeta naranja quedaba cortada)
          className="flex h-[calc(100svh-62px)] flex-col gap-3 overflow-auto bg-brown px-4 pt-4 pb-7 text-cream [&>*]:shrink-0"
        >
          <div data-anim="reveal" className="flex items-center justify-between gap-2.5 px-0.5 pt-0.5 pb-1 text-xs">
            <span className="flex items-center gap-2">
              <span
                className="h-[7px] w-[7px] rounded-full"
                style={{ background: status.open ? STATUS_DOT.open : STATUS_DOT.closed }}
              />
              <strong className="font-bold">{status.title}</strong>
              <span className="text-on-dark-2">{status.detail}</span>
            </span>
            <span className="text-[10px] font-bold tracking-[.18em] text-peach uppercase">Menú</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {MOBILE_NAV.map((n, i) => (
              <a
                key={n.href}
                data-anim="reveal"
                data-delay={120 + i * 50}
                href={n.href}
                onClick={onCloseNav}
                className="relative flex last:odd:col-span-2 flex-col gap-1.5 overflow-hidden rounded-[18px] border border-[rgba(253,245,236,.12)] bg-[rgba(253,245,236,.05)] px-3 py-2.5 text-cream hover:text-cream"
              >
                {n.key ? (
                  <>
                    {/* Tarjeta compacta: el número y la foto en una fila, y el nombre justo debajo (pedido de Denise) */}
                    <span className="flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-[.06em] text-peach">{twoDigits(i + 1)}</span>
                      <img
                        src={thumb(n.key)}
                        alt=""
                        className="block h-8 w-8 rounded-full border-2 border-[rgba(253,245,236,.2)] object-cover"
                      />
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="font-serif text-[19px] leading-[1.1] font-semibold">{n.label}</span>
                      <span className="text-xs text-on-dark-2">{n.hint}</span>
                    </span>
                  </>
                ) : (
                  // Tu opinión no lleva número (pedido de Denise): el nombre y la estrella en una sola fila
                  <span className="flex items-center justify-between gap-3">
                    <span className="flex flex-col gap-0.5">
                      <span className="font-serif text-[19px] leading-[1.1] font-semibold">{n.label}</span>
                      <span className="text-xs text-on-dark-2">{n.hint}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-[rgba(253,245,236,.2)] bg-[linear-gradient(135deg,#D9844E,#A94F27)] text-[15px] text-white"
                    >
                      ★
                    </span>
                  </span>
                )}
              </a>
            ))}
          </div>

          {/* Vitto Club va debajo de las secciones, antes de reservar (pedido de Denise) */}
          <button
            type="button"
            data-anim="reveal"
            data-delay="380"
            onClick={onClub}
            className="relative grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-[22px] border-0 bg-[linear-gradient(135deg,#D9844E,#A94F27)] p-3.5 text-left text-white"
          >
            <span
              data-anim="spin"
              className="pointer-events-none absolute -top-[50px] -right-[50px] h-[130px] w-[130px] rounded-full border-2 border-dashed border-white/[.28]"
            />
            {heroReward ? (
              <RewardPhoto
                key={heroReward.id}
                photoUrl={heroReward.photoUrl}
                className="h-[52px] w-[52px] rounded-[14px]"
              />
            ) : (
              <span className="grid h-[52px] w-[52px] place-items-center rounded-[14px] bg-white/[.22]">
                <GiftIcon size={22} />
              </span>
            )}
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-serif text-lg leading-[1.1] font-bold">Vitto Club</span>
              <span className="text-xs opacity-[.92]">
                {heroReward ? `Sumá puntos y canjeá · ${heroReward.name}` : 'Sumá puntos en cada visita'}
              </span>
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[.22] text-[15px]">→</span>
          </button>
          <button
            type="button"
            data-anim="reveal"
            data-delay="420"
            onClick={onReserve}
            className="flex items-center justify-between rounded-full border-0 bg-cream px-5 py-[15px] text-[15px] font-bold text-ink"
          >
            Reservar una mesa <span aria-hidden="true">→</span>
          </button>
          {/* Debajo de reservar, uno parecido para llevar a Instagram (pedido de Denise) */}
          <a
            data-anim="reveal"
            data-delay="450"
            href={SITE.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-full border border-[rgba(253,245,236,.45)] bg-transparent px-5 py-[14px] text-[15px] font-bold text-cream hover:bg-[rgba(253,245,236,.08)] hover:text-cream"
          >
            Seguinos en Instagram <span aria-hidden="true">↗</span>
          </a>

          <div
            data-anim="reveal"
            data-delay="480"
            className="flex items-center justify-between gap-2.5 px-0.5 pt-1.5 text-xs text-on-dark-3"
          >
            <span>Ruta E-53 · La Granja</span>
            <span className="flex gap-2">
              <a
                href={SITE.mapSearchUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-[rgba(253,245,236,.25)] px-[11px] py-1.5 text-cream hover:text-cream"
              >
                Mapa
              </a>
            </span>
          </div>
        </nav>
      )}
    </header>
  )
}
