import { buildEmailHtml, EMAIL_FOOTER, EMAIL_LOGO_CONTENT_ID, withFooter } from './notification-email.js';

// US-14 (contrato S5 §3.8.3): el correo lleva el logo fijo, el mensaje con las variables reemplazadas y el pie fijo
describe('buildEmailHtml()', () => {
  const body = 'Hola Carolina: tenés 120 pts que vencen el 20/11/2026.';

  it('lleva el logo (imagen inline por cid), el mensaje y el pie fijo', () => {
    const html = buildEmailHtml(body);

    expect(html).toContain(`<img src="cid:${EMAIL_LOGO_CONTENT_ID}"`);
    expect(html).toContain('alt="Vitto Club"');
    expect(html).toContain(body);
    expect(html).toContain(EMAIL_FOOTER);
  });

  it('el logo va arriba, después el mensaje y al final el pie', () => {
    const html = buildEmailHtml(body);

    expect(html.indexOf('cid:')).toBeLessThan(html.indexOf(body));
    expect(html.indexOf(body)).toBeLessThan(html.indexOf(EMAIL_FOOTER));
  });

  it('el texto y el HTML dicen lo mismo: el mensaje y el pie son los mismos', () => {
    const text = withFooter(body);
    const html = buildEmailHtml(body);

    expect(text).toBe(`${body}\n\n${EMAIL_FOOTER}`);
    for (const part of [body, EMAIL_FOOTER]) {
      expect(text).toContain(part);
      expect(html).toContain(part);
    }
  });

  it('escapa lo que escribió el Administrador o trae una variable: no se puede meter HTML en el correo', () => {
    const html = buildEmailHtml('Hola <b>{x}</b> & "amigos" <script>alert(1)</script>');

    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
    expect(html).toContain('Hola &lt;b&gt;{x}&lt;/b&gt; &amp; &quot;amigos&quot; &lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('respeta los párrafos y los saltos de línea del mensaje', () => {
    const html = buildEmailHtml('Primero\nsegunda línea\n\nOtro párrafo');

    expect(html).toContain('Primero<br>segunda línea</p>');
    expect(html).toContain('Otro párrafo</p>');
    expect(html.match(/<p /g)).toHaveLength(2);
  });

  it('es un documento HTML completo en castellano', () => {
    const html = buildEmailHtml(body);

    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<html lang="es">');
  });
});
