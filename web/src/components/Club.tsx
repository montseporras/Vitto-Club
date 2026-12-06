import { useState } from 'react'
import { SITE } from '@/config/site'
import { CLUB_STEPS, LEVELS } from '@/data/content'
import { EASE } from '@/lib/animations'
import { ReviewsPanel } from './Reviews'

/** Demo de la app: empieza en 450 pts, cada visita suma 125 y al pasar 1400 vuelve a 450. */
function PhoneDemo() {
  const [points, setPoints] = useState(450)
  const level = [...LEVELS].reverse().find((l) => points >= l.from) ?? LEVELS[0]
  const pct = Math.min(100, (points / level.goal) * 100)
  const mission = Math.min(3, Math.floor((points - 450) / 125) + 1)

  return (
    <div
      data-anim="float"
      data-dur="4200"
      className="flex w-[min(100%,380px)] flex-col gap-3.5 rounded-[40px] border-8 border-[#1A0C05] bg-cream px-[18px] pt-[22px] pb-[26px] text-ink shadow-[0_40px_90px_rgba(0,0,0,.45)]"
    >
      <div className="flex items-center justify-between border-b border-line px-1 pt-1 pb-3">
        <span className="font-serif text-[22px] font-bold">Inicio</span>
        <span className="rounded-full border border-line-2 bg-white px-2.5 py-1.5 text-[11px] font-semibold">
          Consultas y reservas
        </span>
      </div>
      <div className="flex flex-col gap-3.5 rounded-[22px] bg-[linear-gradient(135deg,#D9844E,#A94F27)] p-5 text-white">
        <div className="flex flex-col gap-0.5">
          <span className="font-serif text-2xl font-bold">¡Hola, Lucía!</span>
          <span className="text-[13px] opacity-90" aria-live="polite">
            Tenés <strong>{points} pts</strong> para canjear
          </span>
        </div>
        <div className="flex flex-col gap-2 rounded-2xl bg-white px-4 py-3.5 text-ink">
          <div className="flex items-baseline justify-between">
            <span className="font-serif text-[17px] font-bold">Nivel {level.name}</span>
            <span className="text-xs text-muted-4">
              {points} / {level.goal} pts
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#FBE6D4]">
            <div
              className="h-full rounded-full bg-terra"
              style={{ width: `${pct}%`, transition: `width .7s ${EASE}` }}
            />
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-[18px] border-[1.5px] border-orange bg-white px-4 py-3.5">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-bold">Misión del mes</span>
          <span className="text-xs text-muted-4">Vení 3 viernes a la pizza libre</span>
        </div>
        <span className="rounded-full bg-[#FBE6D4] px-2.5 py-1.5 text-xs font-bold text-terra">{mission} / 3</span>
      </div>
      <button
        type="button"
        onClick={() => setPoints((p) => (p >= 1400 ? 450 : p + 125))}
        className="rounded-full border-0 bg-terra px-4 py-[13px] text-sm font-bold text-white hover:bg-terra-dark"
      >
        Simular una visita · +125 pts
      </button>
    </div>
  )
}

/** 09 — Vitto Club: niveles, pasos y la demo de la app. */
export function Club({ onClub }: { onClub: () => void }) {
  return (
    <section
      id="club"
      className="relative scroll-mt-[70px] overflow-hidden bg-[linear-gradient(160deg,#3A1D10_0%,#2B160B_60%)] text-cream"
    >
      <div
        data-anim="float"
        data-dur="5000"
        className="pointer-events-none absolute -bottom-40 -left-[120px] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(232,145,63,.28),rgba(232,145,63,0)_70%)]"
      />
      <div className="wrap relative grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-center gap-[clamp(48px,6vw,96px)] py-[clamp(80px,10vw,140px)]">
        <div className="flex flex-col gap-[26px]">
          <span data-anim="reveal" className="kicker text-peach">
            <span className="kicker-line" />
            09 — Vitto Club
          </span>
          <h2
            data-anim="reveal"
            data-delay="100"
            className="m-0 font-serif text-[clamp(42px,5.4vw,84px)] leading-[.98] font-semibold tracking-[-.02em]"
          >
            Hacete miembro. <span className="text-peach italic">Cada visita suma.</span>
          </h2>
          <p data-anim="reveal" data-delay="200" className="m-0 max-w-[48ch] text-lg leading-[1.6] text-on-dark-1">
            Nuestro programa de fidelización. Acumulás puntos con cada consumo, subís de nivel, completás
            misiones del mes y canjeás recompensas con un código único.
          </p>
          <div data-anim="reveal" data-delay="280" className="grid grid-cols-3 gap-2.5">
            {LEVELS.map((l) => (
              <div
                key={l.name}
                className="flex flex-col gap-2 rounded-[20px] border border-[rgba(253,245,236,.18)] bg-[rgba(253,245,236,.04)] p-4 transition-[background,translate] duration-[250ms] hover:-translate-y-1 hover:bg-[rgba(253,245,236,.1)]"
              >
                <span
                  className="h-[34px] w-[34px] rounded-full shadow-[inset_0_-3px_0_rgba(0,0,0,.18)]"
                  style={{ background: l.color }}
                />
                <span className="font-serif text-xl font-bold">{l.name}</span>
                <span className="text-xs leading-[1.4] text-on-dark-2">{l.description}</span>
              </div>
            ))}
          </div>
          <ol className="m-0 flex list-none flex-col p-0">
            {CLUB_STEPS.map((s, i) => (
              <li
                key={s.title}
                data-anim="reveal"
                data-delay={i * 100}
                className="grid grid-cols-[48px_1fr] gap-4 border-t border-[rgba(253,245,236,.16)] py-[18px]"
              >
                <span className="font-serif text-[26px] text-peach">{i + 1}</span>
                <div className="flex flex-col gap-1">
                  <span className="text-[17px] font-bold">{s.title}</span>
                  <span className="justify text-[15px] leading-normal text-on-dark-2">{s.body}</span>
                </div>
              </li>
            ))}
          </ol>
          <div data-anim="reveal" data-delay="200" className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onClub}
              data-anim="shimmer"
              className="shimmer rounded-full border-0 px-[30px] py-[18px] text-base font-extrabold shadow-[0_12px_34px_rgba(232,145,63,.4)]"
            >
              Quiero ser miembro →
            </button>
            <a
              href={SITE.club.loginUrl}
              className="rounded-full border border-[rgba(253,245,236,.4)] px-[26px] py-[17px] text-base font-semibold text-cream hover:bg-[rgba(253,245,236,.08)] hover:text-white"
            >
              Ya soy miembro · Ingresar
            </a>
          </div>
        </div>
        {/* En celular no se muestra la demo de la app (pedido de Denise) */}
        <div className="hidden justify-center min-[720px]:flex">
          <div data-anim="reveal" data-delay="200" className="flex w-full justify-center">
            <PhoneDemo />
          </div>
        </div>
      </div>
    </section>
  )
}

/** 10 — Tu opinión: invitación a dejar una reseña en Google y algunas de las que ya nos dejaron. */
export function Opinion() {
  return (
    <section id="opinion" className="scroll-mt-[70px] bg-sand">
      <div className="wrap grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-center gap-[clamp(40px,6vw,96px)] py-[clamp(80px,10vw,140px)]">
        <div className="flex flex-col gap-[26px]">
          <span data-anim="reveal" className="kicker">
            10 — Tu opinión
          </span>
          <h2 data-anim="reveal" data-delay="100" className="h2 text-balance">
            Contale al mundo <span className="text-terra italic">cómo te fue.</span>
          </h2>
          <p data-anim="reveal" data-delay="200" className="m-0 max-w-[48ch] text-lg leading-[1.6] text-pretty text-muted-1">
            Somos un lugar chico sobre la ruta y la mayoría de la gente nos descubre por las reseñas en Google.
            Cada opinión ayuda a que otra familia, otro viajero o un vecino de las sierras nos encuentre y se
            anime a parar.
          </p>
          <div data-anim="reveal" data-delay="250" className="flex flex-wrap items-center gap-3">
            <a
              href={SITE.reviewUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-terra px-6 py-3.5 text-[15px] font-bold text-white hover:bg-terra-dark hover:text-white"
            >
              Dejar mi opinión
            </a>
            <span className="text-sm text-muted-4">Te lleva menos de un minuto.</span>
          </div>
        </div>
        <ReviewsPanel />
      </div>
    </section>
  )
}

/** Cierre terracota con "Vitto Club ✦" gigante de fondo. */
export function ClubClosing({ onClub }: { onClub: () => void }) {
  return (
    <section className="relative overflow-hidden bg-terra text-cream">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center opacity-[.14]">
        <div data-anim="marquee" data-dur="30000" className="flex w-max">
          {Array.from({ length: 4 }, (_, i) => (
            <span
              key={i}
              className="pr-[60px] font-serif text-[clamp(120px,16vw,240px)] leading-none font-extrabold whitespace-nowrap"
            >
              Vitto Club ✦
            </span>
          ))}
        </div>
      </div>
      <div className="wrap relative flex flex-wrap items-end justify-between gap-8 py-[clamp(72px,9vw,120px)]">
        <div className="flex max-w-[760px] flex-col gap-[18px]">
          <span data-anim="reveal" className="text-xs font-extrabold tracking-[.22em] text-gold uppercase">
            Vitto Club
          </span>
          <h2
            data-anim="reveal"
            data-delay="100"
            className="m-0 font-serif text-[clamp(44px,6.4vw,104px)] leading-[.95] font-bold tracking-[-.03em]"
          >
            Sumate y empezá a sumar puntos hoy.
          </h2>
        </div>
        <div data-anim="reveal" data-delay="200" className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onClub}
            className="rounded-full border-0 bg-cream px-8 py-5 text-[17px] font-extrabold text-ink shadow-[0_14px_34px_rgba(43,22,11,.3)] transition-[translate,scale,background] duration-200 hover:-translate-y-[3px] hover:scale-[1.02] hover:bg-white"
          >
            Ser miembro de Vitto Club →
          </button>
        </div>
      </div>
    </section>
  )
}
