# Web de La Vitto

Sitio público del restaurante (La Vitto Comidas y Café). Es una app aparte de Vitto Club
(`frontend/`), con el mismo stack: React, Vite, TypeScript y Tailwind.

Réplica del prototipo `pagina web - prototipos/La Vitto Web/` (ver su `PROMPT_CLAUDE_CODE.md`).

## Cómo correrla

```bash
cd web
npm install
npm run dev      # http://localhost:5174
npm run lint
npm run build
```

Los botones del club llevan a la app de Vitto Club (`/login` y `/registro`). Su dirección se configura
con `VITE_CLUB_URL` (ver `.env.example`); por defecto, `http://localhost:5173`.

## Dónde está cada cosa

- `src/config/site.ts`: WhatsApp, redes, reseña de Google, mapa, videos y links del club.
- `src/data/content.ts`: recompensas, carta, propuestas, platos, galería, niveles y horarios.
- `src/data/photos.ts`: las fotos reales del restaurante (en `public/landing-media/fotos/`, sacadas del Drive). El video del inicio está en `public/landing-media/videos/`.
- `src/lib/animations.ts`: animaciones con `data-anim` (Web Animations API) y parallax.
- `src/lib/schedule.ts`: horarios y estado "Abierto ahora" en hora de Argentina.
- `src/components/`: una sección por archivo (o por grupo de secciones) y las ventanas.

## Pendiente (contenido real)

Nada de fotos ni videos: ya son todos del restaurante (elegidos del Drive el 05/12/2026, falta que Denise los revise).

## Cambiar una foto o un video

Con `scripts/cambiar-media.ps1` (usa ffmpeg): convierte el archivo al tamaño y formato de la web y reemplaza el que tiene ese nombre en `public/landing-media/`.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\cambiar-media.ps1 -Lista
powershell -ExecutionPolicy Bypass -File scripts\cambiar-media.ps1 -Archivo "C:\ruta\video.mp4" -Nombre hero
powershell -ExecutionPolicy Bypass -File scripts\cambiar-media.ps1 -Archivo "C:\ruta\foto.jpg" -Nombre lasagna
```

Video: `hero` (el de arriba de todo). Fotos: los nombres que muestra `-Lista` (la de "Desde la cocina" es `cocinaBollos`).
