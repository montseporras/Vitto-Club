import { Outlet } from 'react-router'
import { AppFooter, AppHeader } from '@/shared/components/navigation/AppHeader'
import { Icon } from '@/shared/components/ui/Icon'
import { ICONS } from '@/shared/components/ui/icons'
import { LANDING_URL } from '@/shared/lib/env'
import { appHeaderStyles } from '@/styles/ui'

/**
 * Layout de las vistas de acceso (ingreso y registro). En pantallas grandes ocupa
 * exactamente el alto de la ventana y solo se desplaza el formulario.
 */
export function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col lg:h-svh lg:overflow-hidden">
      <AppHeader area="Ingreso" showBack={false}>
        {/* La landing es otra app (web/): se navega con un link común, no con el router */}
        <a href={LANDING_URL} className={appHeaderStyles.back}>
          <Icon d={ICONS.arrowLeft} className="size-4" />
          Volver a La Vitto
        </a>
      </AppHeader>

      <main className="flex w-full flex-1 lg:min-h-0">
        <Outlet />
      </main>

      <AppFooter />
    </div>
  )
}
