import type { EmailAttachment } from './email-sender.js';

// US-14 (contrato S5 §3.5.4 y §3.8.3): el logo fijo de Vitto Club que lleva cada correo. No se configura (S5-35): el
// backend lo lleva en sus recursos y lo adjunta dentro del propio correo (imagen inline, `cid:logo`).
export abstract class EmailLogo {
  // Rechaza si no se puede leer el logo: el envío queda FAILED con ese motivo en vez de salir sin logo
  abstract load(): Promise<EmailAttachment>;
}
