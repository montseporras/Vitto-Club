/** En desarrollo, MSW simula la API salvo que se apague con VITE_API_MOCKS=false. */
export const MOCKS_ENABLED =
  import.meta.env.DEV && import.meta.env.VITE_API_MOCKS !== 'false'

/**
 * Landing de La Vitto (carpeta web/ del repo). Desplegadas, comparten dominio y la landing está en
 * "/"; en desarrollo corre aparte, en el puerto 5174. Se cambia con VITE_LANDING_URL.
 */
export const LANDING_URL =
  import.meta.env.VITE_LANDING_URL ?? (import.meta.env.DEV ? 'http://localhost:5174' : '/')
