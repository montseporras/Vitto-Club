/*
 * Preguntas frecuentes de la web (pedido de Denise, 06/12/2026). Se muestran en el panel "Preguntas
 * frecuentes" del final de la página y también van, iguales, a los datos para Google (FAQPage) y a
 * llms.txt (src/config/seo.ts), así que tienen que decir solo cosas confirmadas por La Vitto.
 *
 * Sin import.meta.env: este archivo también lo usa el build (vite.config.ts).
 */
import { CONTACT } from '../config/contact.ts'
import { weeklyHoursText } from '../lib/schedule.ts'

export type FaqLink = { label: string; href: string }
export type Faq = { question: string; answer: string; link?: FaqLink }

const WHATSAPP: FaqLink = { label: 'Escribinos por WhatsApp', href: `https://wa.me/${CONTACT.whatsappNumber}` }

export const FAQS: Faq[] = [
  {
    question: '¿Qué es La Vitto?',
    answer:
      'La Vitto Comidas y Café es un restaurante familiar de comida casera en La Granja, Sierras Chicas, Córdoba. Hacemos pastas caseras, milanesas, carnes, pizzas, sándwiches, cafetería y postres caseros, con porciones abundantes y buenos precios, en un lugar tranquilo y rodeado de naturaleza.',
  },
  {
    question: '¿Dónde está La Vitto y cómo llego?',
    answer:
      'Estamos sobre la Ruta E-53, en La Granja (Córdoba), en las Sierras Chicas. Desde la ciudad de Córdoba son unos 50 minutos en auto y desde Jesús María, unos 25 minutos. Para llegar sin vueltas, lo mejor es entrar desde el link de Google Maps.',
    link: { label: 'Ver en Google Maps', href: CONTACT.placeUrl },
  },
  {
    question: '¿Cuáles son los horarios?',
    answer: weeklyHoursText(),
  },
  {
    question: '¿Qué tipo de comida tienen?',
    answer:
      'Comida casera: entradas, tablas para compartir, milanesas de ternera o pollo, pastas caseras, pizzas caseras, platos de mar, sándwiches y lomos, opciones saludables y postres caseros. La carta completa, con precios, está en la sección "La carta" de esta página.',
  },
  {
    question: '¿Se puede reservar?',
    answer:
      'Sí, por WhatsApp. En esta página, con "Reservar" o con "Contactanos por WhatsApp", elegís el día, el horario y la cantidad de personas, y te armamos el mensaje para mandarlo. La reserva queda sujeta a disponibilidad y te la confirmamos por ahí.',
    link: WHATSAPP,
  },
  {
    question: '¿Qué propuestas especiales tienen?',
    answer:
      'De martes a viernes al mediodía, menú ejecutivo: una propuesta casera distinta cada día. Los viernes por la noche, pizza libre. Los domingos, merienda buffet. Y de martes a domingo, platos de la carta para llevar.',
  },
  {
    question: '¿Cómo es la merienda buffet?',
    answer:
      'Es los domingos: una mesa con variedad de cosas ricas, cascada de chocolate y la primera infusión incluida. Ideal para ir en familia o con amigos.',
  },
  {
    question: '¿Tienen opciones vegetarianas, sin TACC o para chicos?',
    answer:
      'Sí. Hay opciones vegetarianas, como la Tabla Vitto vegetariana y la hamburguesa veggie, y ensaladas. Para celíacos tenemos opciones aptas sin TACC: consultanos por WhatsApp antes de venir. Y hay menú infantil para menores de 8 años, con postre y bebida incluidos.',
    link: WHATSAPP,
  },
  {
    question: '¿Hay estacionamiento?',
    answer:
      'No tenemos estacionamiento propio. El local está frente a la ruta y se puede estacionar en la vereda, sujeto a disponibilidad.',
  },
  {
    question: '¿El lugar es accesible para personas con movilidad reducida?',
    answer:
      'La entrada tiene rampa y, si reservás, te guardamos una mesa cerca de la entrada. El baño no es cómodo para silla de ruedas: es chico y tiene 2 escalones.',
  },
  {
    question: '¿Qué medios de pago aceptan?',
    answer: 'En el local trabajamos con efectivo, QR, transferencia y tarjeta de débito.',
  },
  {
    question: '¿Hacen eventos o catering?',
    answer:
      'Sí. Organizamos cumpleaños, bautismos, comuniones, aniversarios, reuniones familiares, encuentros de trabajo y fiestas de fin de año, con almuerzos, cenas, pizza libre o merienda buffet. También hacemos catering para eventos fuera del restaurante. Contanos qué tenés en mente y armamos la propuesta.',
    link: WHATSAPP,
  },
  {
    question: '¿Tienen comida para llevar?',
    answer: 'Sí, de martes a domingo, que es cuando abrimos: viandas y platos de la carta para retirar en el mostrador.',
  },
  {
    question: '¿Qué es Vitto Club?',
    answer:
      'Es nuestro programa de fidelización, gratis: sumás puntos con cada consumo, subís de nivel, completás misiones del mes y canjeás recompensas con un código único en el mostrador.',
  },
  {
    question: '¿Cómo me comunico con ustedes?',
    answer:
      'Por WhatsApp, que es donde respondemos más rápido. También estamos en Instagram (@lavitto.comidas).',
    link: WHATSAPP,
  },
]
