import { createContext, useContext, type KeyboardEvent, type MouseEvent } from 'react'

/**
 * Visor de fotos en grande (pedido de Denise): toda foto de la página se puede tocar para verla grande y
 * pasar, con flechas, por las demás fotos de su mismo grupo (el carrusel, la cinta, la sección).
 */
export type LightboxItem = { src: string; caption: string; video?: { src: string; poster: string } }
export type OpenLightbox = (items: LightboxItem[], index: number) => void

export const LightboxContext = createContext<OpenLightbox>(() => {})

/** Abre el visor con un grupo de fotos, empezando por la de la posición `index`. */
export const useLightbox = () => useContext(LightboxContext)

/**
 * Atributos para que un elemento abra el visor con clic, Enter o espacio. Si el clic o la tecla vienen de
 * un botón o un enlace que está adentro (como las flechas de un carrusel), no se abre: ese control hace
 * lo suyo, como antes.
 */
export const zoomProps = (label: string, open: () => void) => {
  const fromInnerControl = (e: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => {
    const control = (e.target as HTMLElement).closest('button, a')
    return control !== null && control !== e.currentTarget && e.currentTarget.contains(control)
  }
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    onClick: (e: MouseEvent<HTMLElement>) => {
      if (!fromInnerControl(e)) open()
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if ((e.key === 'Enter' || e.key === ' ') && !fromInnerControl(e)) {
        e.preventDefault()
        open()
      }
    },
  }
}
