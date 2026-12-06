import { useState } from 'react'
import { isoToDmy } from '@/lib/format'
import { isClosedDay } from '@/lib/schedule'

/*
 * Calendario de la reserva, con el estilo de los calendarios de la app de Vitto Club: mes con flechas,
 * semana desde el lunes, el día elegido en terracota y hoy marcado en naranja. Los días pasados y los
 * que está cerrado el local no se pueden elegir. Fechas 'YYYY-MM-DD'.
 */

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

const monthTitle = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  )
}

const shiftMonth = (month: string, amount: number) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + amount, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Casilleros del mes empezando en lunes: null para los vacíos. */
const monthDays = (month: string): (string | null)[] => {
  const [y, m] = month.split('-').map(Number)
  const first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ]
}

export function Calendar({
  value,
  min,
  onChange,
  onClose,
}: {
  value: string
  /** Hoy: los días anteriores quedan bloqueados. */
  min: string
  onChange: (iso: string) => void
  onClose: () => void
}) {
  const [month, setMonth] = useState((value || min).slice(0, 7))
  const canGoBack = month > min.slice(0, 7)

  return (
    <section
      role="dialog"
      aria-label="Elegir fecha"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onClose()
        }
      }}
      className="rounded-2xl border border-[#F6D0B1] bg-white p-3.5 shadow-[0_20px_25px_-5px_rgba(126,62,32,.15),0_8px_10px_-6px_rgba(126,62,32,.12)]"
    >
      <header className="mb-2.5 flex items-center justify-between">
        <button
          type="button"
          aria-label="Mes anterior"
          disabled={!canGoBack}
          onClick={() => setMonth((m) => shiftMonth(m, -1))}
          className="grid h-8 w-8 place-items-center rounded-full border-0 bg-transparent text-lg font-bold text-terra-dark hover:bg-[#FDF0E4] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
        >
          ‹
        </button>
        <h3 className="m-0 font-serif text-lg font-semibold capitalize text-ink">{monthTitle(month)}</h3>
        <button
          type="button"
          aria-label="Mes siguiente"
          onClick={() => setMonth((m) => shiftMonth(m, 1))}
          className="grid h-8 w-8 place-items-center rounded-full border-0 bg-transparent text-lg font-bold text-terra-dark hover:bg-[#FDF0E4]"
        >
          ›
        </button>
      </header>

      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted-4">
        {WEEKDAYS.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {monthDays(month).map((date, i) => {
          if (!date) return <span key={`empty-${i}`} aria-hidden="true" />
          const selected = date === value
          const isToday = date === min
          const closed = isClosedDay(date)
          const blocked = date < min || closed
          return (
            <button
              key={date}
              type="button"
              aria-pressed={selected}
              aria-label={`${isoToDmy(date)}${closed ? ', cerrado' : ''}${isToday ? ', hoy' : ''}`}
              title={closed ? 'Cerrado' : undefined}
              disabled={blocked}
              onClick={() => {
                onChange(date)
                onClose()
              }}
              className={[
                'h-9 rounded-[10px] border-0 text-[13px] transition-colors disabled:cursor-not-allowed',
                selected
                  ? 'bg-terra font-bold text-white shadow-[0_4px_10px_rgba(169,79,39,.35)]'
                  : isToday
                    ? 'bg-[#FBE6D4] font-bold text-terra-dark ring-1 ring-orange ring-inset hover:bg-[#F8D7BC]'
                    : 'bg-transparent text-ink hover:bg-[#FDF0E4]',
                blocked && !selected && 'bg-transparent text-[#C9BDB1] hover:bg-transparent',
                closed && date >= min && 'line-through',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {Number(date.slice(-2))}
            </button>
          )
        })}
      </div>

      <footer className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted-4">
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] bg-[#FBE6D4] ring-1 ring-orange ring-inset" /> Hoy
          </span>
          <span className="line-through">Lunes cerrado</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-[#E9C9AD] bg-white px-3 py-1 text-[13px] font-bold text-terra-dark hover:bg-[#FDF0E4]"
        >
          Cerrar
        </button>
      </footer>
    </section>
  )
}
