import { useContext } from 'react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { formActionsStyles, modalStyles } from '@/styles/ui'
import { CardDensityContext } from '../ui/card-density'
import { PlainModalContext } from '../ui/plain-modal'

type FormActionsProps = {
  /** Aviso a la izquierda de los botones (ej. "No modificaste ningún dato"). */
  message?: ReactNode
  children: ReactNode
  className?: string
}

/** Botonera al pie del formulario, separada por una línea. */
export function FormActions({ message, children, className }: FormActionsProps) {
  const compact = useContext(CardDensityContext) === 'compact'
  const plain = useContext(PlainModalContext)
  return (
    <div
      className={cn(
        plain ? modalStyles.footer : formActionsStyles.root,
        message && formActionsStyles.rootWithMessage,
        compact && formActionsStyles.compact,
        className,
      )}
    >
      {message && (
        <p role="status" className={formActionsStyles.message}>
          {message}
        </p>
      )}
      {children}
    </div>
  )
}
