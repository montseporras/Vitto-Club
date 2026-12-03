// FOTO-PERFIL (contrato S5 §3.5.3): la foto de perfil del Cliente. Solo se guarda el public_id de
// Cloudinary: la entrega es autenticada y la URL firmada se arma en cada respuesta.
export abstract class CustomerPhotoRepository {
  // null si el cliente no tiene foto
  abstract findPublicId(customerId: number): Promise<string | null>;

  // Bloquea la fila del cliente, guarda el nuevo public_id (null = sin foto) y devuelve el anterior.
  // Va dentro de una transacción: dos cambios a la vez se ordenan y ninguna imagen queda suelta.
  abstract replacePublicId(customerId: number, publicId: string | null): Promise<string | null>;
}
