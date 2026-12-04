// PROMO-CATALOGO: promoción activa que ve el Cliente (GET /customers/me/promociones), la más nueva primero.
export type CustomerPromotion = {
  id: number
  title: string
  description: string
  /** Días y horarios; null = no se muestra */
  schedule: string | null
  /** Foto del carrusel del Inicio (16:9); null = ilustración genérica */
  horizontalPhotoUrl: string | null
  /** Foto del detalle (4:5); null = usa la horizontal o la ilustración */
  verticalPhotoUrl: string | null
}
