// US-14 (contrato S5 §3.8.3): lo que lleva todo correo además del mensaje.

// El pie fijo de todos los correos
export const EMAIL_FOOTER = 'Recibís este correo porque sos parte de Vitto Club.';

// La versión en texto plano del correo: el mensaje y, después de una línea en blanco, el pie fijo
export const withFooter = (body: string): string => `${body}\n\n${EMAIL_FOOTER}`;

// El logo viaja adjunto dentro del propio correo y el HTML lo referencia con `cid:logo` (S5 §3.5.4)
export const EMAIL_LOGO_CONTENT_ID = 'logo';

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);

// La versión HTML del correo (§3.8.3): el logo fijo, el mensaje con las variables ya reemplazadas y el pie fijo. Dice lo
// mismo que withFooter(): lo escrito por el Administrador y los valores de las variables se escapan, así que no
// pueden meter HTML. Un párrafo por cada línea en blanco y un <br> por cada salto de línea.
export function buildEmailHtml(body: string): string {
  const paragraphs = body
    .split(/\n{2,}/)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px 0;">${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`,
    )
    .join('');
  return [
    '<!doctype html>',
    '<html lang="es">',
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>',
    '<body style="margin:0;padding:0;background-color:#f5efe9;">',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5efe9;">',
    '<tr><td align="center" style="padding:24px 12px;">',
    '<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background-color:#ffffff;border-radius:12px;">',
    `<tr><td align="center" style="padding:28px 24px 8px 24px;"><img src="cid:${EMAIL_LOGO_CONTENT_ID}" alt="Vitto Club" width="96" style="display:block;border:0;height:auto;"></td></tr>`,
    `<tr><td style="padding:8px 32px 8px 32px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#5a2a14;">${paragraphs}</td></tr>`,
    `<tr><td align="center" style="padding:16px 32px 28px 32px;border-top:1px solid #eadfd6;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.4;color:#8a7a6e;">${EMAIL_FOOTER}</td></tr>`,
    '</table>',
    '</td></tr>',
    '</table>',
    '</body>',
    '</html>',
  ].join('\n');
}

// Largos de las columnas de `notifications` (contrato S5 §3.15). El correo se manda con el texto completo, pero
// lo que se registra tiene que entrar en la columna: si una variable alargara el texto más de la cuenta, el
// registro igual se guarda (recortado) en vez de fallar después de haber mandado el correo.
export const NOTIFICATION_SUBJECT_MAX = 120;
export const NOTIFICATION_BODY_MAX = 1000;
export const NOTIFICATION_ERROR_MAX = 500;

export const fitColumn = (text: string, max: number): string => (text.length > max ? text.slice(0, max) : text);
