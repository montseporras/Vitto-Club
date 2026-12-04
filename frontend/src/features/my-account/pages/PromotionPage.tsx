// Detalle de una promoción del carrusel del Inicio. PROMO-CATALOGO: la foto vertical (4:5) o, si no tiene, la
// horizontal o la ilustración genérica; el título, la descripción y las condiciones con su ícono. Si la promoción ya no
// está activa (o no existe), vuelve al Inicio.
import { Navigate, useParams } from 'react-router'
import { StatusText } from '@/shared/components/feedback/StatusText'
import { Alert } from '@/shared/components/ui/Alert'
import { Icon } from '@/shared/components/ui/Icon'
import { ICONS } from '@/shared/components/ui/icons'
import { cn } from '@/shared/lib/utils'
import { clientStyles } from '@/styles/ui'
import { useMyPromotions } from '../api/my-account.queries'
import { ClientPageHeader } from '../components/client/ClientUI'
import { PromoPhoto } from '../components/client/PromoCarousel'
import { CUSTOMER_PATHS } from '../lib/paths'

export function PromotionPage() {
  const { id } = useParams()
  const promotions = useMyPromotions()

  const header = <ClientPageHeader title="Promoción" backTo={CUSTOMER_PATHS.root} />
  if (promotions.isPending) {
    return (
      <div className={cn(clientStyles.page, 'md:max-w-3xl lg:max-w-3xl')}>
        {header}
        <StatusText className="py-4 text-center">Cargando…</StatusText>
      </div>
    )
  }
  if (promotions.isError) {
    return (
      <div className={cn(clientStyles.page, 'md:max-w-3xl lg:max-w-3xl')}>
        {header}
        <Alert variant="error">No pudimos cargar la promoción.</Alert>
      </div>
    )
  }

  const promotion = promotions.data.find((entry) => String(entry.id) === id)
  if (!promotion) return <Navigate to={CUSTOMER_PATHS.root} replace />

  const details = [
    ...(promotion.schedule ? [{ icon: ICONS.calendar, text: promotion.schedule }] : []),
    { icon: ICONS.coins, text: 'Tu consumo suma puntos' },
    { icon: ICONS.info, text: 'Válido para consumo en el local' },
  ]

  return (
    <div className={cn(clientStyles.page, 'md:max-w-3xl lg:max-w-3xl')}>
      {header}

      <article className="grid overflow-hidden rounded-3xl shadow-lg shadow-accent-900/15 sm:grid-cols-[42%_1fr]">
        <PromoPhoto
          url={promotion.verticalPhotoUrl ?? promotion.horizontalPhotoUrl}
          className="aspect-[4/5] w-full sm:h-full"
        />
        <div className="grid content-start gap-3 bg-gradient-to-br from-accent-800 to-[#4f2714] p-6 text-white">
          <span className="justify-self-start rounded-full bg-accent-200 px-3 py-1 text-sm font-bold text-accent-900">
            ¡Promo especial!
          </span>
          <h2 className="font-heading text-3xl leading-tight font-bold">{promotion.title}</h2>
          <p className="whitespace-pre-line text-white/90">{promotion.description}</p>
          <ul className="mt-1 grid gap-2.5">
            {details.map((detail) => (
              <li key={detail.text} className="flex items-center gap-2.5 text-sm font-semibold">
                <Icon d={detail.icon} className="size-5 shrink-0 text-accent-200" />
                {detail.text}
              </li>
            ))}
          </ul>
        </div>
      </article>
    </div>
  )
}
