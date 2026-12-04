import { ROLES } from '@/domain/roles'
import { StatusText } from '@/shared/components/feedback/StatusText'
import { Badge } from '@/shared/components/ui/Badge'
import { useCustomerAccount } from '../api/customers.queries'

/** "Cuenta de acceso" en Clientes → Ver más (CTA-CLI, contrato S5 §3.11). Solo lectura. */
export function CustomerAccountSection({ customerId }: { customerId: number }) {
  const account = useCustomerAccount(customerId)

  return (
    <section aria-labelledby="customer-account-title" className="mt-1 border-t border-accent-100 pt-3">
      <h4 id="customer-account-title" className="mb-1.5 text-[15px] font-bold text-accent-800">
        Cuenta de acceso
      </h4>

      {account.isLoading && <StatusText>Cargando…</StatusText>}

      {/* "El cliente no tiene cuenta." llega como 404: se muestra el mensaje del backend */}
      {account.isError && <p>{account.error.message}</p>}

      {account.data && (
        <div className="flex flex-col gap-1">
          <p>
            <strong>Email:</strong> {account.data.email}
          </p>
          <p>
            <strong>Rol:</strong> {ROLES[account.data.role]}
          </p>
          <p>
            <strong>Estado:</strong> {account.data.active ? 'Activa' : 'Dada de baja'}
            {account.data.mustChangePassword && (
              <>
                {' · '}
                <Badge variant="accent">Contraseña inicial sin cambiar</Badge>
              </>
            )}
          </p>
        </div>
      )}
    </section>
  )
}
