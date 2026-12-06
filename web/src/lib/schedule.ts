/*
 * Horarios del local y estado "Abierto ahora", en hora de Argentina (UTC−3, sin horario de verano).
 */

/** Franjas por día de la semana (0 = domingo), en minutos desde las 00:00. */
export const SCHEDULE: Record<number, [open: number, close: number][]> = {
  0: [[720, 1170]],
  1: [],
  2: [[540, 900], [1110, 1440]],
  3: [[540, 900], [1110, 1440]],
  4: [[540, 900], [1110, 1440]],
  5: [[540, 900], [1110, 1440]],
  6: [[540, 1440]],
}

export const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const formatMinutes = (m: number) => {
  const v = m % 1440
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`
}

/** Día de la semana, minuto del día y fecha (YYYY-MM-DD) en Argentina. */
export function argentinaNow(now: number) {
  const d = new Date(now - 3 * 3600e3)
  return {
    day: d.getUTCDay(),
    minute: d.getUTCHours() * 60 + d.getUTCMinutes(),
    iso: d.toISOString().slice(0, 10),
  }
}

/** Día de la semana (0 = domingo) de una fecha 'YYYY-MM-DD'. */
export const weekdayOf = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay()

/** El local está cerrado ese día (hoy, los lunes). */
export const isClosedDay = (iso: string) => SCHEDULE[weekdayOf(iso)].length === 0

/** Lee una hora escrita a mano ("21", "21:30", "21.30", "2130") y la devuelve en minutos, o null. */
export function parseTime(text: string): number | null {
  const match = text.trim().replace(/\s*(hs?|horas?)\.?$/i, '').match(/^(\d{1,2})(?:[:.]?(\d{2}))?$/)
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2] ?? 0)
  return h > 24 || m > 59 || (h === 24 && m > 0) ? null : h * 60 + m
}

/** Minutos → "HH:MM". */
export const formatTime = (m: number) => formatMinutes(m).padStart(5, '0')

/**
 * Revisa la hora escrita para reservar ese día: tiene que estar dentro del horario (hasta una hora
 * antes de cerrar) y, si es hoy, no haber pasado. Devuelve el error o null.
 */
export function reservationTimeError(iso: string, minute: number, now: number): string | null {
  const ranges = SCHEDULE[weekdayOf(iso)]
  if (!ranges.some(([open, close]) => minute >= open && minute <= close - 60)) {
    const hours = ranges.map(([a, b]) => `${formatMinutes(a)} a ${b === 1440 ? '24:00' : formatMinutes(b)}`)
    return `Ese día atendemos de ${hours.join(' y de ')}. Elegí un horario hasta una hora antes de cerrar.`
  }
  const today = argentinaNow(now)
  if (iso === today.iso && minute <= today.minute) return 'Ese horario ya pasó. Elegí uno más tarde.'
  return null
}

/**
 * Horarios de toda la semana en una oración, agrupando los días seguidos con el mismo horario
 * ("Martes a viernes, de 9:00 a 15:00 y de 18:30 a 24:00. Sábado, …"). Lo usan las preguntas frecuentes.
 */
export function weeklyHoursText(): string {
  const label = (d: number) => DAY_NAMES[d][0].toUpperCase() + DAY_NAMES[d].slice(1)
  const text = (d: number) =>
    SCHEDULE[d].length
      ? SCHEDULE[d].map(([a, b]) => `de ${formatMinutes(a)} a ${b >= 1440 ? '24:00' : formatMinutes(b)}`).join(' y ')
      : 'cerrado'
  const order = [1, 2, 3, 4, 5, 6, 0]
  const groups: { from: number; to: number; hours: string }[] = []
  for (const d of order) {
    const last = groups[groups.length - 1]
    if (last && last.hours === text(d)) last.to = d
    else groups.push({ from: d, to: d, hours: text(d) })
  }
  return groups
    .map((g) => `${g.from === g.to ? label(g.from) : `${label(g.from)} a ${DAY_NAMES[g.to]}`}, ${g.hours}.`)
    .join(' ')
}

export type OpenStatus ={ open: boolean; title: string; detail: string }

export function openStatus(now: number): OpenStatus {
  const { day, minute } = argentinaNow(now)
  const current = SCHEDULE[day].find(([a, b]) => minute >= a && minute < b)
  if (current) {
    return {
      open: true,
      title: 'Abierto ahora',
      detail: `hasta las ${current[1] === 1440 ? '24:00' : formatMinutes(current[1])}`,
    }
  }
  const later = SCHEDULE[day].find(([a]) => a > minute)
  if (later) return { open: false, title: 'Cerrado', detail: `abrimos hoy a las ${formatMinutes(later[0])}` }
  for (let i = 1; i < 8; i++) {
    const d = (day + i) % 7
    if (SCHEDULE[d].length) {
      const when = i === 1 ? 'mañana' : `el ${DAY_NAMES[d]}`
      return { open: false, title: 'Cerrado', detail: `abrimos ${when} a las ${formatMinutes(SCHEDULE[d][0][0])}` }
    }
  }
  return { open: false, title: 'Cerrado', detail: '' }
}

/** Fila de horarios a resaltar hoy: 0 = Lunes, 1 = Martes a viernes, 2 = Sábado, 3 = Domingo. */
export function todayHoursRow(now: number) {
  const { day } = argentinaNow(now)
  return day === 0 ? 3 : day === 1 ? 0 : day === 6 ? 2 : 1
}

export const STATUS_DOT = { open: '#6FBF69', closed: '#E8913F' } as const
