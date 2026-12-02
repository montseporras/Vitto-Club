import { EMAIL_LOGO_CONTENT_ID } from '../domain/notification-email.js';
import { FileEmailLogo } from './file-email-logo.js';

// US-14 (S5 §3.5.4): el logo fijo sale de los recursos del backend
describe('FileEmailLogo', () => {
  it('lee el logo real de src/assets y lo ofrece como imagen inline con el contentId del HTML', async () => {
    const logo = await new FileEmailLogo().load();

    expect(logo).toMatchObject({ filename: 'logo-vitto.png', contentType: 'image/png', contentId: EMAIL_LOGO_CONTENT_ID });
    // Es un PNG de verdad (firma de los primeros bytes) y no está vacío
    expect([...logo.content.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(logo.content.length).toBeGreaterThan(1000);
  });

  it('lo lee una sola vez: los envíos siguientes reutilizan el mismo archivo', async () => {
    const provider = new FileEmailLogo();

    const first = await provider.load();
    const second = await provider.load();

    expect(second).toBe(first);
  });
});
