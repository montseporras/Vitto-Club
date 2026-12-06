import { useEffect, useRef, useState, type ReactNode } from 'react'
import logoCream from '@/assets/logo-crema.webp'
import { SITE } from '@/config/site'
import type { Reward } from '@/data/rewards'
import { trackEvent } from '@/lib/analytics'
import { isoToDmy, pointsLabel } from '@/lib/format'
import { useEscape } from '@/lib/hooks'
import { argentinaNow, DAY_NAMES, formatTime, parseTime, reservationTimeError } from '@/lib/schedule'
import { Calendar } from './Calendar'
import { RewardPhoto } from './ui'

/**
 * Ventana base: fondo oscuro con blur, entrada "sheet". En celular es una hoja que sube desde abajo;
 * en escritorio, una ventana centrada. Se cierra con el fondo, con Escape o con "Cerrar ✕".
 */
export function Sheet({
  sm,
  label,
  width,
  backdrop,
  blur,
  onClose,
  className,
  children,
}: {
  sm: boolean
  label: string
  width: number
  backdrop: string
  blur: number
  onClose: () => void
  className: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEscape(true, onClose)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('button, a, input')?.focus()
    return () => previous?.focus()
  }, [])
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex justify-center"
      style={{
        background: backdrop,
        backdropFilter: `blur(${blur}px)`,
        WebkitBackdropFilter: `blur(${blur}px)`,
        alignItems: sm ? 'flex-end' : 'center',
        padding: sm ? 0 : 20,
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-anim="sheet"
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[calc(100svh-40px)] overflow-auto ${className}`}
        style={{ width: `min(100%, ${width}px)`, borderRadius: sm ? '28px 28px 0 0' : 26 }}
      >
        {children}
      </div>
    </div>
  )
}

const CLUB_BENEFITS = [
  'Puntos automáticos en cada consumo',
  'Niveles, misiones del mes y bonificación de bienvenida',
  'Canje con código único en el mostrador',
]

/** Vitto Club: invita a iniciar sesión o registrarse (con la recompensa elegida, si vino de una). */
export function ClubModal({ sm, reward, onClose }: { sm: boolean; reward: Reward | null; onClose: () => void }) {
  // "Hacete miembro" parecía que se cobraba algo (pedido de Denise): el título invita a la comunidad
  const title = reward ? 'Iniciá sesión para canjear' : 'Formá parte de la comunidad La Vitto'
  const body = reward
    ? `Para canjear «${reward.name}» necesitás tu cuenta de Vitto Club. Con ella acumulás puntos en cada consumo y los cambiás por recompensas como esta.`
    : 'Iniciá sesión o creá tu cuenta para empezar a acumular puntos en cada visita a La Vitto y canjearlos por recompensas.'

  return (
    <Sheet
      sm={sm}
      label={title}
      width={480}
      backdrop="rgba(43,22,11,.6)"
      blur={6}
      onClose={onClose}
      className="bg-cream shadow-[0_40px_90px_rgba(43,22,11,.45)]"
    >
      <div className="relative flex flex-col gap-3.5 overflow-hidden bg-[linear-gradient(135deg,#D9844E,#A94F27)] px-[26px] pt-[26px] pb-[22px] text-white">
        <div
          data-anim="spin"
          className="absolute -top-[70px] -right-[70px] h-[200px] w-[200px] rounded-full border-2 border-dashed border-white/30"
        />
        <div className="relative flex items-center justify-between">
          <span className="flex items-center gap-2.5">
            <img src={logoCream} alt="" className="h-[30px] w-auto" />
            <span className="font-serif text-xl font-bold">Vitto Club</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border-0 bg-white/20 px-3.5 py-[7px] text-[13px] font-semibold text-white hover:bg-white/[.32]"
          >
            Cerrar ✕
          </button>
        </div>
        <span className="relative font-serif text-[30px] leading-[1.1] font-bold">{title}</span>
        {/* Que se entienda que ser miembro no cuesta nada (pedido de Denise) */}
        <span className="relative self-start rounded-full bg-gold px-3.5 py-1.5 text-[13px] font-extrabold text-brown shadow-[0_6px_16px_rgba(43,22,11,.18)]">
          ✓ Es totalmente gratis: no se cobra nada, ni ahora ni después
        </span>
      </div>
      <div className="flex flex-col gap-[18px] px-[26px] pt-[22px] pb-[26px]">
        {reward && (
          <div className="grid grid-cols-[72px_1fr_auto] items-center gap-3.5 rounded-[18px] border border-line bg-white p-2.5">
            <RewardPhoto photoUrl={reward.photoUrl} iconSize={26} className="h-[72px] w-[72px] rounded-xl" />
            <div className="flex flex-col gap-0.5">
              <span className="text-base font-bold">{reward.name}</span>
              <span className="text-[13px] text-muted-4">Recompensa de Vitto Club</span>
            </div>
            <span className="rounded-full bg-brown px-3 py-[7px] text-[13px] font-extrabold text-gold">
              {pointsLabel(reward.points)}
            </span>
          </div>
        )}
        <p className="m-0 text-[15px] leading-[1.6] text-muted-1">{body}</p>
        <div className="flex flex-col gap-2 text-sm text-muted-1">
          {CLUB_BENEFITS.map((b) => (
            <span key={b} className="flex gap-2.5">
              <span className="font-extrabold text-terra" aria-hidden="true">
                ✓
              </span>
              {b}
            </span>
          ))}
        </div>
        <div className="mt-1 flex flex-col gap-2.5">
          <a
            href={SITE.club.loginUrl}
            onClick={onClose}
            data-anim="shimmer"
            className="shimmer flex items-center justify-between rounded-full px-[22px] py-4 text-base font-extrabold hover:text-white"
          >
            Iniciar sesión en Vitto Club <span aria-hidden="true">→</span>
          </a>
          <a
            href={SITE.club.registerUrl}
            onClick={onClose}
            className="flex items-center justify-between rounded-full border border-line-4 bg-white px-[22px] py-[15px] text-[15px] font-bold text-ink hover:bg-[#F6E6D6] hover:text-ink"
          >
            Todavía no tengo cuenta <span aria-hidden="true">→</span>
          </a>
        </div>
        <span className="text-[13px] leading-normal text-muted-4">
          También te podemos inscribir en caja con tu documento y tu mail.
        </span>
      </div>
    </Sheet>
  )
}

/** Restricciones alimenticias que se pueden marcar, con cuántas personas de la mesa las tienen. */
const DIETS = ['Celiaquía (sin TACC)', 'Vegetariana', 'Vegana', 'Sin lactosa', 'Diabetes', 'Alergia alimentaria']

const field =
  'rounded-xl border border-line-3 bg-white px-3.5 py-3 text-[15px] font-normal text-ink outline-terra focus-visible:outline-2'

const personas = (n: number) => `${n} ${n === 1 ? 'persona' : 'personas'}`

/**
 * Reserva por WhatsApp: arma el mensaje y abre el chat del restaurante. La reserva no queda tomada
 * hasta que el restaurante la confirma por ahí. Queda montada para conservar lo que la persona escribió
 * entre aperturas; al abrir de nuevo vuelve al formulario.
 */
export function ReserveModal({
  sm,
  open,
  now,
  onClose,
}: {
  sm: boolean
  open: boolean
  /** Hora actual (se renueva cada minuto), para el mínimo de la fecha y los horarios de hoy. */
  now: number
  onClose: () => void
}) {
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [time, setTime] = useState('')
  const [people, setPeople] = useState(2)
  const [dietsOpen, setDietsOpen] = useState(false)
  /** Restricción → cuántas personas la tienen (solo las marcadas). */
  const [diets, setDiets] = useState<Record<string, number>>({})
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [summary, setSummary] = useState<string | null>(null)

  if (!open) return null

  const today = argentinaNow(now).iso
  const chosenDiets = DIETS.filter((d) => diets[d]).map((d) => [d, Math.min(diets[d], people)] as const)

  const close = () => {
    onClose()
    setSummary(null)
    setError('')
    setCalendarOpen(false)
  }

  const toggleDiet = (d: string) =>
    setDiets((prev) => {
      const next = { ...prev }
      if (next[d]) delete next[d]
      else next[d] = 1
      return next
    })

  const changeDietCount = (d: string, delta: number) =>
    setDiets((prev) => ({ ...prev, [d]: Math.max(1, Math.min(people, (prev[d] ?? 1) + delta)) }))

  const submit = () => {
    if (name.trim().split(/\s+/).length < 2) return setError('Contanos tu nombre y apellido.')
    if (!date) return setError('Elegí una fecha.')
    if (!time.trim()) return setError('Escribí el horario.')
    const minute = parseTime(time)
    if (minute === null) return setError('Escribí el horario con el formato 21:00.')
    const timeError = reservationTimeError(date, minute, now)
    if (timeError) return setError(timeError)
    const d = new Date(`${date}T12:00:00Z`)
    const when = `${DAY_NAMES[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1} a las ${formatTime(minute)}`
    const text = `${personas(people)}, ${when}`
    const lines = [
      `Hola La Vitto, soy ${name.trim()}. Quiero reservar una mesa para ${text} (sujeto a disponibilidad).`,
      chosenDiets.length
        ? `Restricciones alimenticias: ${chosenDiets.map(([diet, n]) => `${diet[0].toLowerCase()}${diet.slice(1)}: ${personas(n)}`).join('; ')}.`
        : '',
      note.trim() ? `Comentarios: ${note.trim()}` : '',
      'Quedo a la espera de su confirmación. ¡Gracias!',
    ].filter(Boolean)
    trackEvent('reserva_enviada', { personas: String(people) })
    window.open(`https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank')
    setError('')
    setTime(formatTime(minute))
    setSummary(text)
  }

  const notice = (
    <div role="note" className="flex gap-3 rounded-2xl border-2 border-terra bg-[#FBE6D4] px-4 py-3.5 text-ink">
      <span
        aria-hidden="true"
        className="mt-px grid h-6 w-6 shrink-0 place-items-center rounded-full bg-terra text-sm font-extrabold text-white"
      >
        !
      </span>
      <p className="m-0 text-sm leading-normal">
        <strong className="font-extrabold">
          Enviar el mensaje no confirma la reserva. Tu mesa queda reservada recién cuando te la confirmemos por
          WhatsApp.
        </strong>{' '}
        Esperá nuestra respuesta antes de venir.
      </p>
    </div>
  )

  return (
    <Sheet
      sm={sm}
      label="Reservar una mesa"
      width={540}
      backdrop="rgba(43,22,11,.55)"
      blur={4}
      onClose={close}
      className="bg-white shadow-[0_30px_80px_rgba(43,22,11,.35)]"
    >
      <div className="flex items-center justify-between bg-terra px-[26px] py-[22px] text-white">
        <span className="font-serif text-[26px] font-bold">Reservar una mesa</span>
        <button
          type="button"
          onClick={close}
          className="rounded-full border-0 bg-white/[.18] px-3.5 py-[7px] text-[13px] font-semibold text-white hover:bg-white/30"
        >
          Cerrar ✕
        </button>
      </div>

      {summary === null ? (
        <>
          <div className="flex flex-col gap-[18px] px-[26px] py-6">
            <p className="m-0 text-sm leading-normal text-muted-3">
              Completá los datos y te abrimos WhatsApp con el mensaje listo para mandarnos.
            </p>
            {notice}
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              <span>
                Nombre y apellido <span className="font-normal text-muted-4">(sin apodos, por favor)</span>
              </span>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError('')
                }}
                placeholder="Ej.: Lucía Gómez"
                autoComplete="name"
                aria-describedby={error ? 'reserve-error' : undefined}
                className={field}
              />
            </label>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5 text-[13px] font-semibold">
                <span id="date-label">Fecha</span>
                <button
                  type="button"
                  aria-labelledby="date-label"
                  aria-expanded={calendarOpen}
                  aria-haspopup="dialog"
                  aria-describedby={error ? 'reserve-error' : undefined}
                  onClick={() => setCalendarOpen((o) => !o)}
                  className={`${field} flex items-center gap-2 text-left ${date ? '' : 'text-muted-4'}`}
                  style={calendarOpen ? { borderColor: '#A94F27' } : undefined}
                >
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#A94F27"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                  >
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                  </svg>
                  {date ? isoToDmy(date) : 'dd/mm/aaaa'}
                </button>
              </div>
              <div className="flex flex-col gap-1.5 text-[13px] font-semibold">
                <span id="people-label">Personas</span>
                <div
                  role="group"
                  aria-labelledby="people-label"
                  className="flex items-center justify-between rounded-xl border border-line-3 p-1"
                >
                  <button
                    type="button"
                    aria-label="Una persona menos"
                    onClick={() => setPeople((p) => Math.max(1, p - 1))}
                    className="h-[38px] w-[38px] rounded-[10px] border-0 bg-[#FBE6D4] text-lg font-semibold text-terra-dark"
                  >
                    −
                  </button>
                  <span className="text-base font-semibold" aria-live="polite">
                    {people}
                  </span>
                  <button
                    type="button"
                    aria-label="Una persona más"
                    onClick={() => setPeople((p) => Math.min(20, p + 1))}
                    className="h-[38px] w-[38px] rounded-[10px] border-0 bg-[#FBE6D4] text-lg font-semibold text-terra-dark"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {calendarOpen && (
              <Calendar
                value={date}
                min={today}
                onChange={(iso) => {
                  setDate(iso)
                  setError('')
                }}
                onClose={() => setCalendarOpen(false)}
              />
            )}

            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              Horario
              <input
                value={time}
                onChange={(e) => {
                  setTime(e.target.value)
                  setError('')
                }}
                placeholder="Ej.: 21:00"
                inputMode="numeric"
                maxLength={8}
                aria-describedby={`time-hint${error ? ' reserve-error' : ''}`}
                className={field}
              />
              <span id="time-hint" className="text-xs font-normal text-muted-4">
                Escribí la hora a la que querés venir. Sujeto a disponibilidad.
              </span>
            </label>

            <div className="flex flex-col gap-2.5 rounded-2xl border border-line-3 p-1">
              <button
                type="button"
                aria-expanded={dietsOpen}
                aria-controls="diets-panel"
                onClick={() => setDietsOpen((o) => !o)}
                className="flex items-center justify-between gap-3 rounded-xl border-0 bg-transparent px-3 py-2.5 text-left text-[13px] font-semibold text-ink hover:bg-[#FDF0E4]"
              >
                <span>
                  Restricciones alimenticias <span className="font-normal text-muted-4">(opcional)</span>
                  {chosenDiets.length > 0 && (
                    <span className="ml-2 rounded-full bg-terra px-2 py-0.5 text-[11px] font-bold text-white">
                      {chosenDiets.length}
                    </span>
                  )}
                </span>
                <span
                  aria-hidden="true"
                  className="text-terra transition-transform duration-200"
                  style={{ transform: `rotate(${dietsOpen ? 180 : 0}deg)` }}
                >
                  ▾
                </span>
              </button>
              {dietsOpen && (
                <div id="diets-panel" className="flex flex-col gap-2 px-3 pb-3">
                  <span className="text-xs text-muted-4">
                    Marcá las que correspondan y cuántas personas de la mesa las tienen. Podés marcar varias.
                  </span>
                  {DIETS.map((d) => {
                    const on = Boolean(diets[d])
                    const count = Math.min(diets[d] ?? 1, people)
                    return (
                      <div
                        key={d}
                        className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3 py-1.5"
                        style={{ borderColor: on ? '#A94F27' : '#EADBCB', background: on ? '#FDF0E4' : '#fff' }}
                      >
                        <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-sm font-semibold">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => toggleDiet(d)}
                            className="h-4 w-4 accent-[#A94F27]"
                          />
                          {d}
                        </label>
                        {on && (
                          <div
                            role="group"
                            aria-label={`Personas con ${d.toLowerCase()}`}
                            className="flex items-center gap-2"
                          >
                            <button
                              type="button"
                              aria-label="Una persona menos"
                              disabled={count <= 1}
                              onClick={() => changeDietCount(d, -1)}
                              className="h-7 w-7 rounded-lg border-0 bg-[#FBE6D4] font-semibold text-terra-dark disabled:opacity-40"
                            >
                              −
                            </button>
                            <span className="min-w-[64px] text-center text-xs font-semibold" aria-live="polite">
                              {personas(count)}
                            </span>
                            <button
                              type="button"
                              aria-label="Una persona más"
                              disabled={count >= people}
                              onClick={() => changeDietCount(d, 1)}
                              className="h-7 w-7 rounded-lg border-0 bg-[#FBE6D4] font-semibold text-terra-dark disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              <span>
                Comentarios <span className="font-normal text-muted-4">(opcional)</span>
              </span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Cumpleaños, silla para bebé, galería, alguna alergia en particular…"
                className={`${field} resize-y`}
              />
            </label>
            {error && (
              <span id="reserve-error" role="alert" className="text-[13px] font-semibold text-[#B3261E]">
                {error}
              </span>
            )}
          </div>
          <div className="flex justify-end gap-2.5 border-t border-line bg-cream px-[26px] py-[18px]">
            <button
              type="button"
              onClick={close}
              className="rounded-full border border-line-3 bg-white px-[22px] py-3 text-[15px] font-semibold text-ink hover:bg-[#F6E6D6]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={submit}
              className="rounded-full border-0 bg-terra px-[22px] py-3 text-[15px] font-semibold text-white hover:bg-terra-dark"
            >
              Enviar por WhatsApp
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-3.5 px-[26px] py-8">
          <span className="font-serif text-[28px] font-semibold">¡Gracias, {name.trim().split(/\s+/)[0]}!</span>
          <p className="m-0 text-[15px] leading-[1.55] text-muted-2">
            Abrimos WhatsApp con tu pedido: {summary}. Si no se abrió, escribinos al WhatsApp del restaurante.
          </p>
          {notice}
          <button
            type="button"
            onClick={close}
            className="mt-1.5 self-start rounded-full border-0 bg-terra px-[22px] py-3 text-[15px] font-semibold text-white hover:bg-terra-dark"
          >
            Listo
          </button>
        </div>
      )}
    </Sheet>
  )
}

const choiceBtn =
  'flex w-full items-center gap-4 rounded-[20px] border border-line-2 bg-white px-5 py-[18px] text-left text-ink transition-[border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-terra'

/**
 * "¿Qué necesitás?": la abren los botones de WhatsApp de la página (no el "Reservar" del navbar, que va
 * directo al formulario). Reservar abre el formulario de reserva; consultar abre el chat de WhatsApp sin
 * mensaje armado (pedido de Denise).
 */
export function ContactModal({ sm, onReserve, onClose }: { sm: boolean; onReserve: () => void; onClose: () => void }) {
  return (
    <Sheet
      sm={sm}
      label="Contactanos por WhatsApp"
      width={480}
      backdrop="rgba(43,22,11,.55)"
      blur={4}
      onClose={onClose}
      className="bg-cream shadow-[0_30px_80px_rgba(43,22,11,.35)]"
    >
      <div className="flex items-center justify-between gap-4 bg-terra px-[26px] py-[22px] text-white">
        <span className="font-serif text-[26px] leading-[1.1] font-bold">¿Qué necesitás?</span>
        <button
          type="button"
          onClick={onClose}
          className="flex-none rounded-full border-0 bg-white/[.18] px-3.5 py-[7px] text-[13px] font-semibold text-white hover:bg-white/30"
        >
          Cerrar ✕
        </button>
      </div>
      <div className="flex flex-col gap-3 px-[22px] pt-6 pb-8">
        <button type="button" onClick={onReserve} className={choiceBtn}>
          <span
            aria-hidden="true"
            className="grid h-11 w-11 flex-none place-items-center rounded-full bg-[#FBE6D4] text-xl"
          >
            🍽️
          </span>
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-base font-bold">Quiero reservar</span>
            <span className="text-[13px] leading-snug text-muted-3">Completá los datos y te armamos el mensaje.</span>
          </span>
          <span aria-hidden="true" className="text-lg text-terra">
            →
          </span>
        </button>
        <a
          href={`https://wa.me/${SITE.whatsappNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClose}
          className={`${choiceBtn} hover:text-ink`}
        >
          <span
            aria-hidden="true"
            className="grid h-11 w-11 flex-none place-items-center rounded-full bg-[#FBE6D4] text-xl"
          >
            💬
          </span>
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-base font-bold">Quiero consultar algo</span>
            <span className="text-[13px] leading-snug text-muted-3">Te abrimos WhatsApp para que nos escribas.</span>
          </span>
          <span aria-hidden="true" className="text-lg text-terra">
            ↗
          </span>
        </a>
      </div>
    </Sheet>
  )
}
