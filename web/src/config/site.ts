/*
 * Datos de contacto y enlaces de la web. Varios son provisorios (PROMPT_CLAUDE_CODE.md §5,
 * "Contenido pendiente"): cuando estén los reales, se cambian acá y en ningún otro lado.
 */

import { CONTACT } from './contact'

/**
 * Dirección de la app de Vitto Club (frontend/). Desplegadas, las dos comparten dominio (ver
 * vercel.json en la raíz): la landing en "/" y la app en el resto de las rutas, así que alcanza con la
 * ruta ("/login"). En desarrollo corren en puertos distintos y se usa el de la app. Ver .env.example.
 */
const CLUB_URL = (
  import.meta.env.VITE_CLUB_URL ?? (import.meta.env.DEV ? 'http://localhost:5173' : '')
).replace(/\/$/, '')

export const SITE = {
  /** WhatsApp, Instagram, reseña de Google y cómo llegar: en contact.ts. */
  ...CONTACT,
  mapEmbedUrl:
    'https://maps.google.com/maps?q=La+Vitto+Comidas+y+Caf%C3%A9,+La+Granja,+C%C3%B3rdoba&z=15&output=embed',
  /** Cartas en Google Drive (sección La carta). Se abren en una pestaña nueva. */
  menu: {
    digitalUrl: 'https://drive.google.com/drive/folders/18qZJPI99whDhKZToFErgpS-bucVjOVQ0?usp=drive_link',
    takeawayUrl: 'https://drive.google.com/drive/folders/1z2wx3NAAITXrwkV7vBj2MCALDzSytrEy?usp=drive_link',
  },
  /** Pantallas de la app de Vitto Club. */
  club: {
    loginUrl: `${CLUB_URL}/login`,
    registerUrl: `${CLUB_URL}/registro`,
  },
  /** Muestra el botón flotante de Vitto Club en escritorio. */
  showFloatingClubButton: true,
  /** Video del inicio, en public/landing-media/videos/. Al reemplazarlo, subir el ?v= para que el navegador no muestre el anterior. */
  heroVideo: '/landing-media/videos/hero.mp4?v=2',
  heroPoster: '/landing-media/videos/hero-poster.webp?v=2',
  /** Video del Lomo completo (Lo que más se pide), en la misma carpeta. */
  lomoVideo: { src: '/landing-media/videos/destacadoLomo.mp4', poster: '/landing-media/videos/destacadoLomo-poster.webp' },
} as const
