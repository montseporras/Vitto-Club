import { useContext, type ReactNode } from 'react'
import { formSectionStyles, modalStyles } from '@/styles/ui'
import { PlainModalContext } from '../ui/plain-modal'

type FormSectionProps = {
  /** Ya no se muestra (el título pasó a mayúsculas + línea); se mantiene para no tocar cada pantalla que la usa. */
  step?: number
  title: string
  children: ReactNode
}

/** Bloque del formulario, con título en mayúsculas para ubicarse rápido. */
export function FormSection({ title, children }: Readonly<FormSectionProps>) {
  const plain = useContext(PlainModalContext)
  return (
    <fieldset className={formSectionStyles.root}>
      <legend className={plain ? modalStyles.sectionTitle : formSectionStyles.legend}>
        <span className={plain ? undefined : formSectionStyles.title}>{title}</span>
      </legend>
      <div className={formSectionStyles.grid}>{children}</div>
    </fieldset>
  )
}
