import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Web pública de La Vitto. Corre aparte de la app de Vitto Club (frontend/), en otro puerto.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // Carpeta propia para los archivos del build: se despliega junto con frontend/, que usa assets/
  build: { assetsDir: 'landing-assets' },
  // /api va al backend de Vitto Club, igual que en frontend/: de ahí salen las recompensas reales
  server: {
    port: 5174,
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } },
  },
  preview: { port: 4174 },
})
