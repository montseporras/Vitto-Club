import { SITE } from '@/config/site'
import { TICKER } from '@/data/content'
import type { Reward } from '@/data/rewards'
import { pointsLabel } from '@/lib/format'
import { STATUS_DOT, type OpenStatus } from '@/lib/schedule'
import { PulseDot, RewardPhoto } from './ui'

const TITLE: { word: string; delay: number; accent?: boolean }[] = [
  { word: 'Comida', delay: 100 },
  { word: 'casera,', delay: 220 },
  { word: 'al', delay: 340 },
  { word: 'pie', delay: 440 },
  { word: 'de', delay: 540 },
  { word: 'las', delay: 640 },
  { word: 'sierras.', delay: 760, accent: true },
]

type HeroProps = {
  wide: boolean
  status: OpenStatus
  /** La recompensa real que se muestra ahora; null = no hay ninguna y no se muestra la tarjeta */
  reward: Reward | null
  heroIndex: number
  total: number
  onContact: () => void
  onReward: (r: Reward) => void
}

export function Hero({ wide, status, reward, heroIndex, total, onContact, onReward }: HeroProps) {
  return (
    <section
      id="inicio"
      className="relative flex min-h-[max(640px,100svh)] overflow-hidden bg-brown text-cream"
    >
      <div data-anim="kenburns" className="absolute inset-0">
        <video
          data-autoplay="1"
          src={SITE.heroVideo}
          poster={SITE.heroPoster}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(30,14,6,.6)_0%,rgba(30,14,6,.15)_30%,rgba(30,14,6,.25)_55%,rgba(30,14,6,.9)_100%)]" />

      <div className="wrap relative flex w-full flex-col justify-end gap-[26px] pt-[140px] pb-[clamp(36px,5vw,64px)]">
        <span data-anim="reveal" className="kicker text-peach-pale">
          <span className="kicker-line" />
          La Granja · Sierras Chicas · Córdoba
        </span>

        <h1
          aria-label="Comida casera, al pie de las sierras."
          className="m-0 flex max-w-[12ch] flex-wrap gap-x-[.22em] font-serif text-[clamp(50px,8.6vw,136px)] leading-[.8] font-semibold tracking-[-.03em]"
        >
          {TITLE.map((t) => (
            <span key={t.word} aria-hidden="true" className="-mb-[.12em] inline-block overflow-hidden pb-[.2em]">
              <span
                data-anim="rise"
                data-delay={t.delay}
                className={`inline-block ${t.accent ? 'text-peach italic' : ''}`}
              >
                {t.word}
              </span>
            </span>
          ))}
        </h1>

        <div className="flex flex-wrap items-end justify-between gap-7">
          <div data-anim="reveal" data-delay="900" className="flex max-w-[520px] flex-col gap-[22px]">
            <p className="m-0 text-[clamp(16px,1.4vw,19px)] leading-[1.55] text-pretty text-[#F6E6D6]">
              Pastas caseras, carnes, pizzas y cafetería sobre la Ruta E-53. Porciones abundantes y una
              atención cercana, como en casa.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onContact}
                className="rounded-full border-0 bg-cream px-7 py-4 text-base font-bold text-ink transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white"
              >
                Contactanos por WhatsApp
              </button>
              <a
                href="#carta"
                className="rounded-full border border-[rgba(253,245,236,.6)] px-7 py-[15px] text-base font-semibold text-cream hover:bg-[rgba(253,245,236,.12)] hover:text-white"
              >
                Ver la carta
              </a>
            </div>
          </div>

          {!reward ? null : wide ? (
            <div data-anim="reveal" data-delay="1150">
              <div
                data-anim="float"
                className="flex w-[340px] flex-col gap-3 rounded-3xl bg-[rgba(253,245,236,.96)] p-4 text-ink shadow-[0_30px_70px_rgba(0,0,0,.4)]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[11px] font-extrabold tracking-[.14em] text-terra uppercase">
                    <PulseDot size={8} color="#E8913F" />
                    Canjeable en Vitto Club
                  </span>
                  <span className="text-[11px] text-muted-4">
                    {heroIndex + 1} / {total}
                  </span>
                </div>
                <div className="grid grid-cols-[84px_1fr] items-center gap-3.5">
                  <RewardPhoto
                    key={reward.id}
                    photoUrl={reward.photoUrl}
                    iconSize={30}
                    className="h-[84px] w-[84px] rounded-2xl"
                  />
                  <div className="flex flex-col gap-1">
                    <span className="font-serif text-xl leading-[1.15] font-bold">{reward.name}</span>
                    <span className="text-[13px] font-bold text-terra">{pointsLabel(reward.points)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onReward(reward)}
                  className="flex justify-between rounded-full border-0 bg-terra px-4 py-3 text-left text-sm font-bold text-white hover:bg-terra-dark"
                >
                  Canjear <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          ) : (
            <div data-anim="reveal" data-delay="1000" className="w-full">
              <button
                type="button"
                data-anim="float"
                onClick={() => onReward(reward)}
                className="grid w-full grid-cols-[60px_minmax(0,1fr)_auto] items-center gap-3 rounded-[22px] border-0 bg-[rgba(253,245,236,.96)] py-2.5 pr-3 pl-2.5 text-left text-ink shadow-[0_20px_50px_rgba(0,0,0,.35)]"
              >
                <RewardPhoto
                  key={reward.id}
                  photoUrl={reward.photoUrl}
                  className="h-[60px] w-[60px] rounded-[14px]"
                />
                <span className="flex min-w-0 flex-col gap-[3px]">
                  <span className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-[.14em] text-terra uppercase">
                    <PulseDot size={7} color="#E8913F" />
                    Canjeable en Vitto Club
                  </span>
                  <span className="font-serif text-lg leading-[1.15] font-bold">{reward.name}</span>
                </span>
                <span className="rounded-full bg-brown px-2.5 py-[7px] text-xs font-extrabold whitespace-nowrap text-gold">
                  {pointsLabel(reward.points)}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-[rgba(253,245,236,.25)] pt-[18px] text-sm">
          <span className="flex items-center gap-2.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: status.open ? STATUS_DOT.open : STATUS_DOT.closed }}
            />
            <strong className="font-semibold">{status.title}</strong>
            <span className="text-[#E9D3BF]">{status.detail}</span>
          </span>
          {total > 0 && (
            <a href="#recompensas" className="flex items-center gap-2 font-semibold text-peach-pale hover:text-white">
              Descubrí las recompensas ↓
            </a>
          )}
        </div>
      </div>
    </section>
  )
}

/** Franja terracota con las frases que pasan (marquee de 38 s). */
export function Ticker() {
  const items = [...TICKER, ...TICKER]
  return (
    <div className="overflow-hidden border-y border-terra-dark bg-terra text-cream" aria-label="Novedades">
      <div data-anim="marquee" data-dur="38000" className="flex w-max py-4">
        {items.map((t, i) => (
          <span
            key={i}
            aria-hidden={i >= TICKER.length}
            className="flex items-center gap-7 pr-7 font-serif text-[22px] whitespace-nowrap italic"
          >
            {t}
            <span className="text-base text-gold not-italic">✦</span>
          </span>
        ))}
      </div>
    </div>
  )
}
