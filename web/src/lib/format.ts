/** Puntos con separador de miles: 1500 → "1.500 pts". */
export const pointsLabel = (n: number) => `${n.toLocaleString('es-AR')} pts`

/** Número de dos dígitos: 1 → "01". */
export const twoDigits = (n: number) => String(n).padStart(2, '0')

/** 'YYYY-MM-DD' → 'DD/MM/AAAA' */
export const isoToDmy = (iso: string) => iso.split('-').reverse().join('/')
