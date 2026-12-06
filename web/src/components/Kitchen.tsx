import { PROPOSALS } from '@/data/content'
import { photo } from '@/data/photos'
import { EASE } from '@/lib/animations'
import { useLightbox, zoomProps } from '@/lib/lightbox'
import { PhotoFill } from './ui'

/** Banda "Desde la cocina": la foto de los bollos de masa, con parallax −0.18. */
export function Kitchen() {
  const openLightbox = useLightbox()
  return (
    // Tocar la banda abre la foto en grande (con el mouse; para teclado y lectores es una foto de fondo)
    <section
      onClick={() => openLightbox([{ src: photo('cocinaBollos').src, caption: 'Bollos de masa amasados a mano' }], 0)}
      className="relative h-[clamp(460px,78vh,760px)] cursor-zoom-in overflow-hidden bg-brown text-cream"
    >
      <div data-parallax="-0.18" className="absolute inset-x-0 -inset-y-[12%]">
        <img
          src={photo('cocinaBollos').src}
          alt="Bollos de masa amasados a mano"
          className="block h-full w-full object-cover"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(30,14,6,.85)_0%,rgba(30,14,6,.35)_60%,rgba(30,14,6,.1)_100%)]" />
      <div className="wrap relative flex h-full flex-col justify-center gap-[22px]">
        <span data-anim="reveal" className="kicker text-peach">
          Desde la cocina
        </span>
        <h2
          data-anim="reveal"
          data-delay="120"
          className="m-0 max-w-[11ch] font-serif text-[clamp(44px,7vw,112px)] leading-[.95] font-semibold tracking-[-.03em]"
        >
          Amasado a mano, <span className="text-peach italic">todos los días.</span>
        </h2>
        <p data-anim="reveal" data-delay="240" className="m-0 max-w-[56ch] text-lg leading-[1.6] text-on-dark-1">
          En La Vitto creemos que los buenos momentos también se preparan con dedicación. Por eso, amasamos a mano
          nuestras masas de pizza y nuestros panes, cuidando cada detalle para que disfrutes de algo rico en cada
          visita.
        </p>
      </div>
    </section>
  )
}

/** 03 — Propuestas: cuatro tarjetas en dos columnas. */
export function Proposals() {
  const openLightbox = useLightbox()
  const items = PROPOSALS.map((p) => ({ src: photo(p.key).src, caption: p.title }))
  return (
    <section id="propuestas" className="scroll-mt-[70px] bg-sand">
      <div className="wrap py-[clamp(80px,10vw,140px)]">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-5">
            <span data-anim="reveal" className="kicker">
              03 — Propuestas
            </span>
            <h2 data-anim="reveal" data-delay="100" className="h2">
              Cada día, <span className="text-terra italic">algo distinto.</span>
            </h2>
          </div>
          <p data-anim="reveal" data-delay="200" className="m-0 max-w-[40ch] text-base leading-[1.6] text-muted-2">
            La oferta cambia según el día y el horario. Todo se puede comer en el salón o llevar.
          </p>
        </div>
        <div className="rail-sm grid grid-cols-1 gap-6 min-[900px]:grid-cols-2">
          {PROPOSALS.map((p, i) => (
            <article
              key={p.title}
              data-anim="reveal"
              data-delay={i * 110}
              className="rail-item flex flex-col overflow-hidden rounded-[26px] bg-white shadow-[0_1px_2px_rgba(90,42,20,.06)] hover:-translate-y-1.5 hover:shadow-[0_24px_50px_rgba(90,42,20,.16)]"
              style={{ transition: `translate .35s ${EASE}, box-shadow .35s, transform .2s` }}
            >
              <div
                className="relative aspect-[16/10] cursor-zoom-in overflow-hidden"
                {...zoomProps(`Ver foto: ${p.title}`, () => openLightbox(items, i))}
              >
                <PhotoFill photo={photo(p.key)} alt={p.alt} />
                <span className="pointer-events-none absolute top-3.5 left-3.5 z-[2] rounded-full bg-cream px-[11px] py-[7px] text-[11px] font-extrabold tracking-[.12em] text-terra-dark uppercase">
                  {p.when}
                </span>
              </div>
              <div className="flex flex-col gap-2.5 px-6 pt-[22px] pb-[26px]">
                <h3 className="m-0 font-serif text-[28px] leading-[1.1] font-bold">{p.title}</h3>
                <p className="m-0 text-[15px] leading-[1.55] text-pretty text-muted-2">{p.body}</p>{' '}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
