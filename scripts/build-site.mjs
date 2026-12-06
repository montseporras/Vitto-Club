// Junta los builds de la landing (web/dist) y de la app de Vitto Club (frontend/dist) en un solo sitio,
// dist-site/, para desplegarlos en el mismo dominio (ver vercel.json):
//   - "/"            -> index.html de la landing
//   - cualquier otra -> app.html (la app de Vitto Club; su router resuelve /login, /cliente, /caja…)
// Se corre después de `npm run build` en web/ y en frontend/.
import { cpSync, existsSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = `${root}dist-site`
const appDist = `${root}frontend/dist`
const landingDist = `${root}web/dist`

for (const dir of [appDist, landingDist]) {
  if (!existsSync(dir)) {
    console.error(`Falta ${dir}: corré antes el build de web/ y de frontend/.`)
    process.exit(1)
  }
}

rmSync(out, { recursive: true, force: true })
// 1. La app, con su index.html renombrado a app.html
cpSync(appDist, out, { recursive: true })
renameSync(`${out}/index.html`, `${out}/app.html`)
// 2. La landing encima: index.html, landing-assets/ y favicon (el mismo de la app)
cpSync(landingDist, out, { recursive: true })

console.log('Sitio listo en dist-site/ (landing en "/", la app en el resto de las rutas).')
