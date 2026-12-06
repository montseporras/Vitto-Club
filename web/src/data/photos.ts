/*
 * Fotos reales del restaurante (Drive de La Vitto, "fotos y videos"), en public/landing-media/fotos/.
 * Cada una tiene su versión de 1600 px de lado largo y una miniatura cuadrada de 400 px ("-thumb").
 * lomitos, flanes y bollos son cuadros sacados de los videos. Para cambiar una, se reemplaza el archivo
 * con el mismo nombre.
 */

/** Todas las fotos de la web. */
export const PHOTO_KEYS = [
  // El lugar
  'casaFamilia',
  'casaCartel',
  'cocinaBollos',
  'pizzaLibre',
  'menuEjecutivo',
  'meriendaBuffet',
  'paraLlevar',
  'cartaEntradas',
  'cartaTablas',
  'cartaDeMar',
  'cartaMilanesas',
  'cartaPastas',
  'cartaPizzas',
  'cartaSaludable',
  'cartaInfantil',
  'cartaPostres',
  'destacadoLasagna',
  'destacadoPanqueques',
  'destacadoRabas',
  'destacadoMilanesa',
  'salon',
  'salonArco',
  'galeria',
  'exterior',
  'afuera',
  'rincon',
  'cartaMesa',
  'vinos',
  'rutini',
  // Platos
  'lasagna',
  'lasagnaTop',
  'canelones',
  'noquis',
  'spaetzle',
  'hamburguesa',
  'hamburguesaTabla',
  'lomo',
  'lomoCorte',
  'lomitoCaja',
  'lomitos',
  'empanadas',
  'bollos',
  // Postres
  'brownie',
  'crumble',
  'tartaManzana',
  'frutillas',
  'tortaChoco',
  'panqueques',
  'flanes',
  // Eventos
  'eventoMesa',
  'eventoBandeja',
  'eventoCopas',
  'eventoBocaditos',
  'evento1',
  'evento2',
  'evento3',
  'evento4',
  'evento5',
  'evento6',
  'evento7',
  'evento8',
  'evento9',
  'evento10',
  'comunidad1',
  'comunidad2',
  'comunidad3',
  'comunidad4',
  'comunidad5',
  'comunidad6',
  'comunidad7',
  'comunidad8',
  'comunidad9',
  'comunidad10',
  'comunidad11',
  'comunidad12',
  'comunidad13',
  'comunidad14',
  'comunidad15',
  'comunidad16',
  'comunidad17',
  'comunidad18',
  'comunidad19',
  'comunidad20',
  'comunidad21',
  'comunidad22',
  'comunidad23',
  'comunidad24',
  'comunidad25',
  'comunidad26',
  'comunidad27',
  'comunidad28',
  'comunidad29',
  'comunidad30',
] as const

export type PhotoKey = (typeof PHOTO_KEYS)[number]

export type Photo = { src: string }

const BASE = `${import.meta.env.BASE_URL}landing-media/fotos/`

/**
 * Versión de las fotos que se reemplazaron por otra con el mismo nombre. Sin esto, el navegador puede
 * seguir mostrando la anterior, que ya tenía guardada. Al reemplazar una foto, se le suma 1 acá.
 */
const VERSION: Partial<Record<PhotoKey, number>> = {
  meriendaBuffet: 2,
  cartaTablas: 2,
  // Se volvió a cargar sin el nombre difuminado (Denise: hay autorización para mostrarlo)
  comunidad11: 2,
}

const version = (key: PhotoKey) => (VERSION[key] ? `?v=${VERSION[key]}` : '')

export const photo = (key: PhotoKey): Photo => ({ src: `${BASE}${key}.webp${version(key)}` })

/** Miniatura cuadrada (400 px) de una foto. */
export const thumb = (key: PhotoKey) => `${BASE}${key}-thumb.webp${version(key)}`

/** Versión grande, para el lightbox: es la misma (1600 px). */
export const large = (src: string) => src
