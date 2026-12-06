import { useRef } from 'react'
import type { Reward } from '@/data/rewards'
import { EASE } from '@/lib/animations'
import { pointsLabel } from '@/lib/format'
import { RewardPhoto } from './ui'

const arrowBtn =
  'h-[52px] w-[52px] rounded-full border border-[rgba(253,245,236,.35)] bg-transparent text-xl text-cream hover:bg-[rgba(253,245,236,.1)]'

type RewardsProps = {
  /** Las recompensas reales de Vitto Club (como máximo 6). Sin ninguna, la sección no se muestra. */
  rewards: Reward[]
  onReward: (r: Reward) => void
  onClub: () => void
}

export function Rewards({ rewards, onReward, onClub }: RewardsProps) {
  const rail = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) => {
    const el = rail.current
    if (el) el.scrollBy({ left: dir * Math.min(640, el.clientWidth * 0.8), behavior: 'smooth' })
  }

  if (rewards.length === 0) return null

  return (
    <section id="recompensas" className="relative scroll-mt-[70px] overflow-hidden bg-brown text-cream">
      <div
        data-anim="spin"
        className="pointer-events-none absolute -top-[180px] -right-[180px] h-[520px] w-[520px] rounded-full border border-dashed border-[rgba(242,168,119,.25)]"
      />
      <div className="wrap relative pt-[clamp(72px,9vw,120px)] pb-[clamp(56px,7vw,96px)]">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-7">
          <div className="@container flex w-full max-w-[720px] flex-col gap-[18px]">
            <span data-anim="reveal" className="kicker text-peach">
              <span className="kicker-line" />
              Vitto Club · Recompensas
            </span>
            <h2
              data-anim="reveal"
              data-delay="100"
              className="m-0 font-serif text-[clamp(26px,9cqi,76px)] leading-none font-semibold tracking-[-.02em] text-balance"
            >
              {/* "próxima visita" nunca se separa; "salir con premio" va siempre en el renglón de abajo (pedido de
                  Denise). La letra sale del ancho de la columna (9cqi) para que "Tu próxima visita puede" entre entera. */}
              <span className="whitespace-nowrap">Tu próxima visita puede</span>
              <br />
              salir <span className="text-peach italic">con premio.</span>
            </h2>
            <p
              data-anim="reveal"
              data-delay="200"
              className="m-0 max-w-[52ch] text-[17px] leading-[1.6] text-on-dark-2"
            >
              Cada consumo suma puntos. Estas son algunas de las recompensas que podés canjear con tu cuenta de Vitto
              Club, creada totalmente gratis.
            </p>
          </div>
          <div data-anim="reveal" data-delay="250" className="flex items-center gap-2.5">
            <button type="button" onClick={() => scroll(-1)} aria-label="Anterior" className={arrowBtn}>
              ←
            </button>
            <button type="button" onClick={() => scroll(1)} aria-label="Siguiente" className={arrowBtn}>
              →
            </button>
            <button
              type="button"
              onClick={onClub}
              data-anim="shimmer"
              className="shimmer rounded-full border-0 px-[26px] py-4 text-[15px] font-extrabold shadow-[0_10px_30px_rgba(232,145,63,.35)]"
            >
              Ser miembro →
            </button>
          </div>
        </div>

        <div ref={rail} className="no-scrollbar flex snap-x snap-mandatory gap-[18px] overflow-x-auto px-0.5 pt-2 pb-6">
          {rewards.map((r, i) => (
            <article
              key={r.id}
              data-anim="reveal"
              data-delay={i * 90}
              onClick={() => onReward(r)}
              className="flex flex-[0_0_clamp(250px,24vw,300px)] cursor-pointer snap-start flex-col overflow-hidden rounded-[26px] bg-cream text-ink hover:-translate-y-2 hover:-rotate-[.6deg] hover:shadow-[0_26px_50px_rgba(0,0,0,.45)]"
              style={{ transition: `translate .35s ${EASE}, rotate .35s ${EASE}, box-shadow .35s, transform .2s` }}
            >
              <div className="relative aspect-[4/4.2]">
                <RewardPhoto photoUrl={r.photoUrl} iconSize={56} className="absolute inset-0 h-full w-full" />
                <span className="pointer-events-none absolute top-3.5 left-3.5 z-[2] rounded-full bg-brown px-3 py-[7px] text-[13px] font-extrabold text-gold">
                  {pointsLabel(r.points)}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-3 px-5 pt-[18px] pb-5">
                <h3 className="m-0 font-serif text-[22px] leading-[1.15] font-bold">{r.name}</h3>
                {r.description && <span className="justify text-sm leading-[1.45] text-muted-3">{r.description}</span>}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onReward(r)
                  }}
                  className="mt-auto flex items-center justify-between border-0 border-t border-line bg-transparent px-0 pt-3 text-sm font-bold text-terra"
                  style={{ borderTopStyle: 'solid' }}
                >
                  Canjear
                  <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-terra text-white">
                    →
                  </span>
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-8 gap-y-3 text-sm text-on-dark-2">
          <span>★ Bonificación de bienvenida en tu primer consumo</span>
          <span>★ Misiones mensuales con puntos extra</span>
          <span>★ Canje con código único en el mostrador</span>
        </div>
      </div>
    </section>
  )
}
