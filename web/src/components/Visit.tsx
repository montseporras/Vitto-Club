import logoCream from '@/assets/logo-crema.webp'
import { SITE } from '@/config/site'
import { HOURS_ROWS } from '@/data/content'
import { photo } from '@/data/photos'
import { useLightbox, zoomProps, type LightboxItem } from '@/lib/lightbox'
import { PhotoFill } from './ui'

/** 01 — Visitanos: dirección, horarios (con la fila de hoy resaltada), pagos y el mapa. */
export function Visit({ todayRow, onContact }: { todayRow: number; onContact: () => void }) {
  const openLightbox = useLightbox()
  return (
    <section id="visitanos" className="wrap scroll-mt-[70px] py-[clamp(80px,10vw,140px)]">
      {/* En dos columnas, la foto toma el alto del texto (pedido de Denise); apiladas, una foto apaisada */}
      <div className="grid grid-cols-1 items-start gap-[clamp(40px,6vw,96px)] min-[1000px]:grid-cols-2 min-[1000px]:items-stretch">
        <div className="flex flex-col gap-7">
          <span data-anim="reveal" className="kicker">
            01 — Visitanos
          </span>
          <h2 data-anim="reveal" data-delay="100" className="h2">
            Tu mesa al norte de <span className="text-terra italic">Sierras Chicas.</span>
          </h2>
          <p data-anim="reveal" data-delay="200" className="m-0 max-w-[46ch] text-lg leading-[1.6] text-muted-1">
            Nos encontramos en La Granja, Córdoba. A unos 50 minutos de la ciudad de Córdoba y a 25 minutos de Jesús
            María. Un lugar rodeado de naturaleza que no te podés perder.
          </p>
          <div data-anim="reveal" data-delay="250" className="flex flex-wrap gap-3">
            <a
              href={SITE.directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-terra px-6 py-3.5 text-[15px] font-bold text-white hover:bg-terra-dark hover:text-white"
            >
              Cómo llegar
            </a>
            <button
              type="button"
              onClick={onContact}
              className="rounded-full border border-line-4 bg-transparent px-6 py-[13px] text-[15px] font-semibold text-ink hover:bg-[#F6E6D6]"
            >
              Contactanos por WhatsApp
            </button>
          </div>
          <div
            data-anim="reveal"
            data-delay="300"
            className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-7"
          >
            <div className="flex flex-col gap-2.5">
              <span className="col-title">Horarios</span>
              {HOURS_ROWS.map(([days, time], i) => (
                <div
                  key={days}
                  className="flex justify-between gap-3 text-[15px]"
                  style={{ color: i === todayRow ? '#A94F27' : '#4A3426', fontWeight: i === todayRow ? 700 : 400 }}
                >
                  <span>{days}</span>
                  <span className="text-right">{time}</span>
                </div>
              ))}
              <span className="text-[13px] leading-[1.45] text-muted-4">
                Pueden cambiar en fines de semana largos y feriados.
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              <span className="col-title">Medios de pago</span>
              <span className="text-[15px] leading-[1.6] text-muted-1">
                Efectivo, código QR, transferencia y tarjeta de débito.
              </span>
              <span className="col-title mt-2.5">Servicio</span>
              <span className="text-[15px] leading-[1.6] text-muted-1">
                En el salón y para llevar. No hacemos delivery.
              </span>
            </div>
          </div>
        </div>
        <div
          data-anim="zoom"
          {...zoomProps('Ver foto: Las mesas de afuera de La Vitto', () =>
            openLightbox([{ src: photo('exterior').src, caption: 'Las mesas de afuera de La Vitto' }], 0),
          )}
          className="relative aspect-[4/3] cursor-zoom-in overflow-hidden rounded-[28px] bg-placeholder min-[1000px]:aspect-auto min-[1000px]:h-full"
        >
          <PhotoFill photo={photo('exterior')} alt="Las mesas de afuera de La Vitto" />
        </div>
      </div>

      <div data-anim="reveal" className="mt-[clamp(40px,6vw,72px)] flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b-2 border-ink pb-2.5">
          <span className="text-[11px] font-extrabold tracking-[.16em] text-terra-dark uppercase">
            Cómo encontrarnos
          </span>
          <a
            href={SITE.directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-bold text-terra hover:text-terra-dark"
          >
            Abrir en Google Maps ↗
          </a>
        </div>
        <div className="relative h-[clamp(320px,42vw,480px)] w-full overflow-hidden rounded-[28px] bg-placeholder">
          <iframe
            title="Mapa de La Vitto"
            src={SITE.mapEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        </div>
      </div>
    </section>
  )
}

/** 02 — La casa: la historia, tres datos y la composición de fotos con el sello que gira. */
/** Las dos fotos de la entrada, para el visor en grande. */
const HOUSE_ITEMS: LightboxItem[] = [
  { src: photo('casaFamilia').src, caption: 'En la entrada de La Vitto' },
  { src: photo('casaCartel').src, caption: 'El cartel de La Vitto en la entrada' },
]

export function House() {
  const openLightbox = useLightbox()
  return (
    <section id="casa" className="wrap scroll-mt-[70px] py-[clamp(80px,11vw,160px)]">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] items-center gap-[clamp(40px,6vw,96px)]">
        <div className="flex flex-col gap-7">
          <span data-anim="reveal" className="kicker">
            02 — La casa
          </span>
          <h2 data-anim="reveal" data-delay="100" className="h2 text-balance">
            Un nombre que viene <span className="text-terra italic">de familia.</span>
          </h2>
          <div
            data-anim="reveal"
            data-delay="200"
            className="flex max-w-[54ch] flex-col gap-[18px] text-lg leading-[1.65] text-muted-1"
          >
            <p className="m-0 text-pretty">
              Hace más de diez años, nuestra dueña atendía una rotisería que ya se llamaba «La Vitto», en honor a su
              primera hija. De esa época quedaron recetas y buena parte de los clientes que hoy siguen viniendo.
            </p>
            <p className="m-0 text-pretty">
              Hace casi dos años abrimos el restaurante en La Granja. Al poco tiempo sumamos la pizza libre de los
              viernes y la merienda buffet de los domingos, y agrandamos el salón y la galería para recibir a más
              familias, parejas y grupos.
            </p>
            <p className="m-0 text-pretty">
              Y seguimos creciendo: renovamos todas las instalaciones para que el lugar sea cada vez más acogedor y
              familiar, y vamos sumando mobiliario para tener más mesas.
            </p>
          </div>
          <div data-anim="reveal" data-delay="300" className="mt-2 grid grid-cols-3 border-t-2 border-ink">
            {[
              ['+10', 'años en la cocina'],
              ['25′', 'desde Jesús María'],
              ['50′', 'desde Córdoba Capital'],
            ].map(([n, label], i) => (
              <div
                key={n}
                className={`flex flex-col gap-1 pt-[18px] ${
                  i === 0 ? 'pr-3' : i === 1 ? 'border-l border-line-2 px-3' : 'border-l border-line-2 pl-3'
                }`}
              >
                <span className="font-serif text-[40px] font-semibold text-terra">{n}</span>
                <span className="text-[13px] text-muted-4">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative h-[clamp(460px,52vw,680px)]">
          <div
            data-anim="zoom"
            className="absolute top-0 left-0 h-[78%] w-[68%] cursor-zoom-in overflow-hidden rounded-[28px]"
            {...zoomProps('Ver foto: En la entrada de La Vitto', () => openLightbox(HOUSE_ITEMS, 0))}
          >
            <PhotoFill photo={photo('casaFamilia')} alt="En la entrada de La Vitto" />
          </div>
          <div data-parallax="0.12" className="absolute right-0 bottom-0 h-[52%] w-[52%]">
            <div
              data-anim="zoom"
              data-delay="250"
              className="relative h-full w-full cursor-zoom-in overflow-hidden rounded-[28px] border-8 border-cream shadow-[0_30px_60px_rgba(90,42,20,.2)]"
              {...zoomProps('Ver foto: El cartel de La Vitto en la entrada', () => openLightbox(HOUSE_ITEMS, 1))}
            >
              <PhotoFill photo={photo('casaCartel')} alt="El cartel de La Vitto en la entrada" />
            </div>
          </div>
          <div
            data-anim="spin"
            className="absolute top-[8%] left-[56%] flex h-32 w-32 items-center justify-center rounded-full bg-terra text-cream shadow-[0_14px_30px_rgba(169,79,39,.35)]"
          >
            <svg viewBox="0 0 100 100" width="128" height="128" className="absolute inset-0" aria-hidden="true">
              <defs>
                <path id="seal-circle" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
              </defs>
              <text
                fill="#FDF5EC"
                style={{ font: "700 10.5px 'DM Sans'", letterSpacing: '2.6px', textTransform: 'uppercase' }}
              >
                <textPath href="#seal-circle">Hecho en casa · Hecho en casa · </textPath>
              </text>
            </svg>
            <img src={logoCream} alt="" className="h-11 w-auto" />
          </div>
        </div>
      </div>
    </section>
  )
}
