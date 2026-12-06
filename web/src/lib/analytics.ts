/*
 * Google Analytics 4. Solo se carga si está VITE_GA_ID (ver .env.example): sin él no se descarga nada
 * ni se mide nada. Se carga cuando la página ya terminó de cargar, para no hacerla más lenta.
 *
 * Además de las visitas, mide los clics que importan para el restaurante (eventos de GA4):
 *   - whatsapp_click: cualquier botón o link a WhatsApp;
 *   - reserva_enviada: el formulario de reserva, cuando abre WhatsApp con el mensaje armado;
 *   - carta_click: las cartas en Google Drive;
 *   - como_llegar_click: Google Maps;
 *   - resena_click: dejar una reseña en Google;
 *   - club_click: iniciar sesión o hacerse miembro de Vitto Club.
 */
const GA_ID: string | undefined = import.meta.env.VITE_GA_ID

type Gtag = (...args: unknown[]) => void
declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: Gtag
  }
}

/** Manda un evento a Google Analytics (si está activo). */
export function trackEvent(name: string, params: Record<string, string> = {}) {
  window.gtag?.('event', name, params)
}

/** Nombre del evento según adónde lleva el link, o null si no se mide. */
function eventForUrl(href: string): string | null {
  if (href.includes('wa.me/')) return 'whatsapp_click'
  if (href.includes('drive.google.com')) return 'carta_click'
  if (href.includes('/review')) return 'resena_click'
  if (href.includes('share.google') || href.includes('google.com/maps')) return 'como_llegar_click'
  if (/\/(login|registro)(\?|$)/.test(href)) return 'club_click'
  return null
}

export function initAnalytics() {
  if (!GA_ID || typeof window === 'undefined') return

  const load = () => {
    window.dataLayer = window.dataLayer ?? []
    window.gtag = function gtag() {
      // gtag.js espera el objeto arguments, no un array
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments)
    }
    window.gtag('js', new Date())
    window.gtag('config', GA_ID)
    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
    document.head.appendChild(script)
  }

  // Clics en links: uno solo para toda la página, sin tocar los componentes
  document.addEventListener(
    'click',
    (event) => {
      const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!link) return
      const name = eventForUrl(link.href)
      if (name) trackEvent(name, { link_url: link.href })
    },
    { capture: true },
  )

  const whenIdle = () =>
    'requestIdleCallback' in window ? window.requestIdleCallback(load, { timeout: 3000 }) : setTimeout(load, 1500)
  if (document.readyState === 'complete') whenIdle()
  else window.addEventListener('load', whenIdle, { once: true })
}
