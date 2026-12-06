import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { buildJsonLd, buildLlmsTxt, buildNoscriptHtml, SEO_DESCRIPTION, SEO_TITLE } from './src/config/seo.ts'

/**
 * Dirección pública del sitio, para canonical, Open Graph, robots.txt y sitemap.xml (necesitan la
 * dirección completa). Sale de, en orden:
 *   1. VITE_SITE_URL (ver .env.example), cuando esté el dominio propio;
 *   2. VERCEL_PROJECT_PRODUCTION_URL, que Vercel define solo en el build con el dominio de producción;
 *   3. http://localhost:5174, en desarrollo.
 */
function resolveSiteUrl(mode: string): string {
  const env = loadEnv(mode, process.cwd(), '')
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const url = env.VITE_SITE_URL || (vercel ? `https://${vercel}` : 'http://localhost:5174')
  return url.replace(/\/$/, '')
}

/**
 * SEO de la landing (src/config/seo.ts): completa el HTML (__SITE_URL__, __SEO_TITLE__,
 * __SEO_DESCRIPTION__ y los datos estructurados del restaurante) y genera robots.txt, sitemap.xml y
 * llms.txt en el build.
 */
function seo(siteUrl: string): Plugin {
  return {
    name: 'la-vitto-seo',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const out = html
          .replaceAll('__SITE_URL__', siteUrl)
          .replaceAll('__SEO_TITLE__', SEO_TITLE)
          .replaceAll('__SEO_DESCRIPTION__', SEO_DESCRIPTION)
          .replaceAll('__NOSCRIPT__', buildNoscriptHtml(siteUrl))
        // Los datos del restaurante van solo en la landing, no en la página 404
        // (en desarrollo, "/" llega como la carpeta y no como index.html: por eso se mira la 404)
        if (ctx.filename.endsWith('404.html')) return out
        return {
          html: out,
          tags: [
            {
              tag: 'script',
              attrs: { type: 'application/ld+json' },
              children: buildJsonLd(siteUrl),
              injectTo: 'head',
            },
          ],
        }
      },
    },
    generateBundle() {
      // Resumen del restaurante para los buscadores con IA (ChatGPT, Perplexity, Gemini)
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: buildLlmsTxt(siteUrl) })
      // Todos los buscadores, incluidos los de IA (Googlebot, Bingbot, OAI-SearchBot…), pueden leer
      // todo menos /api, que son datos del backend y no páginas
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
      })
      // La landing es una sola página: "/"
      const today = new Date().toISOString().slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n' +
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          `  <url>\n    <loc>${siteUrl}/</loc>\n    <lastmod>${today}</lastmod>\n  </url>\n` +
          '</urlset>\n',
      })
    },
  }
}

// Web pública de La Vitto. Corre aparte de la app de Vitto Club (frontend/), en otro puerto.
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), seo(resolveSiteUrl(mode))],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Carpeta propia para los archivos del build: se despliega junto con frontend/, que usa assets/
    assetsDir: 'landing-assets',
    // Dos páginas: la landing y la de "no encontrada" (404.html)
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        notFound: fileURLToPath(new URL('./404.html', import.meta.url)),
      },
    },
  },
  // /api va al backend de Vitto Club, igual que en frontend/: de ahí salen las recompensas reales
  server: {
    port: 5174,
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } },
  },
  preview: { port: 4174 },
}))
