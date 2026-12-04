import { Injectable } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { EMAIL_LOGO_CONTENT_ID } from '../domain/notification-email.js';
import { EmailLogo } from '../domain/port/email-logo.js';
import type { EmailAttachment } from '../domain/port/email-sender.js';

// El logo fijo (S5-35): vive en src/assets y Nest lo copia a dist/assets al compilar. Desde src y desde dist la ruta
// relativa a este archivo es la misma (la usa igual el PDF de estadísticas).
const LOGO_PATH = fileURLToPath(new URL('../../assets/logo-vitto.png', import.meta.url));

// Lee el archivo la primera vez y lo guarda en memoria. Si la lectura falla no se guarda el fallo: el próximo envío
// vuelve a intentarlo.
@Injectable()
export class FileEmailLogo extends EmailLogo {
  private cached: Promise<EmailAttachment> | undefined;

  load(): Promise<EmailAttachment> {
    if (!this.cached) {
      const reading = readFile(LOGO_PATH).then(
        (content): EmailAttachment => ({
          filename: 'logo-vitto.png',
          content,
          contentType: 'image/png',
          contentId: EMAIL_LOGO_CONTENT_ID,
        }),
      );
      this.cached = reading;
      reading.catch(() => {
        if (this.cached === reading) this.cached = undefined;
      });
    }
    return this.cached;
  }
}
