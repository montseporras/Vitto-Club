/*
 * Datos de contacto del restaurante. Están aparte de site.ts porque también los usa el build
 * (vite.config.ts, para los datos de Google y llms.txt), que no tiene import.meta.env.
 */
export const CONTACT = {
  /** WhatsApp del restaurante (formato internacional, sin "+" ni espacios); el mismo que usa la app. */
  whatsappNumber: '5493525432574',
  /** Instagram del restaurante (el mismo que usa la app de Vitto Club). */
  instagramUrl: 'https://www.instagram.com/lavitto.comidas',
  /** Link directo para dejar una reseña en Google. */
  reviewUrl: 'https://g.page/r/CZQXQBIrMWaEEBM/review',
  /** Cómo llegar (link compartido de Google Maps). */
  directionsUrl: 'https://share.google/rZ1LeVyxzQ2dv45V3',
  /** Ficha del restaurante en Google Maps (link compartido por La Vitto). */
  placeUrl: 'https://maps.app.goo.gl/aLhQQnW8bRTBwMuc9',
  /** Plus Code de Google Maps y código postal del local. */
  plusCode: 'XPVQ+GC La Granja, Córdoba',
  postalCode: 'X5115',
  /** Coordenadas del marcador de la ficha de Google Maps. */
  geo: { latitude: -31.006164, longitude: -64.2614266 },
  mapSearchUrl:
    'https://www.google.com/maps/search/?api=1&query=La+Vitto+Comidas+y+Caf%C3%A9+La+Granja+C%C3%B3rdoba',
} as const
