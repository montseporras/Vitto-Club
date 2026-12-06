/*
 * Opiniones de Google Maps (pedido de Denise): algunas de las reseñas reales, transcriptas de las
 * capturas que mandó el 05/12/2026. Hay muchas más en Google. La fecha es el mes en que se publicó,
 * calculado desde lo que mostraba Google ese día ("hace 2 meses" → octubre de 2026), para que no quede
 * desactualizada. Se corrigieron solo errores de tipeo evidentes y se sacaron los emojis.
 */

export type Review = {
  author: string
  stars: number
  /** Mes y año en que se publicó (o solo el año, si Google no daba más precisión) */
  date: string
  text: string
}

export const GOOGLE_RATING = { score: 4.5, total: 'Más de 600' }

/** Mes en que abrimos: las reseñas anteriores en Google son de los dueños anteriores del local. */
export const OPENING_MONTH = 'marzo de 2025'

export const REVIEWS: Review[] = [
  {
    author: 'Sofi Giobergia',
    stars: 5,
    date: 'julio de 2026',
    text: 'El lugar es excelente: las chicas que atienden, un 10. La comida casera del día, todo riquísimo, enormes porciones, gaseosa grande de vidrio. Lasagna triple, ¡increíble! Es un sueño comer ahí. ¡Gracias y volveremos!',
  },
  {
    author: 'Agustín Reinoso',
    stars: 5,
    date: 'noviembre de 2026',
    text: 'Pedimos una milanesa de cheddar y panceta, muy abundante y de muy buena calidad. 10/10. Los mozos excelentes, súper atentos y serviciales. Recomiendo la milanesa para compartir entre 2. (La panera casera y bien calentita ya te da una imagen de lo que se viene.) Sin dudas un lugar que te invita a volver.',
  },
  {
    author: 'Mariano Di Rienzo',
    stars: 5,
    date: 'octubre de 2026',
    text: 'Riquísima la comida, pedimos ñoquis y lasagna. La lasagna zarpada, muy, muy buena. La atención perfecta, muy amables. Ojo con los que toman vino, porque hay dos gemelas, o sea, uno ve cuatro mozas iguales que van y vienen. Para el final tuve que contratar el servicio de carretilla para poder irme, porque no podía caminar de lo pupudo que quedé. Volveré.',
  },
  {
    author: 'José Pablo Sironi',
    stars: 5,
    date: 'noviembre de 2026',
    text: 'En las Sierras Chicas, uno de los mejores restaurantes con la mejor calidad y presentación de los platos de su variado menú. Excelentes empanadas, pastas realmente caseras, ensaladas variadas y exquisitos postres. Porciones muy generosas. Precios muy razonables para la calidad del servicio. ¡La Granja cambió desde hace un par de años y cada vez está mejor!',
  },
  {
    author: 'Euge Giobergia',
    stars: 5,
    date: 'julio de 2026',
    text: 'El mejor lugar para comer de todo con la garantía de que será exquisito y fresco. La atención de Guada y el resto de los chicos es excepcional. Nos da gusto venir todos los fines de semana. La lasagna es la estrella de la casa, las milanesas también. Muchas gracias por hacernos sentir tan bien.',
  },
  {
    author: 'Ignacio Javier González',
    stars: 5,
    date: 'septiembre de 2026',
    text: 'Sin duda es para regresar y seguir probando los platos de la carta. Las sugerencias del día son muy convenientes. Comida deliciosa, abundante, servida en tiempo y bien presentada. Las pastas y la carne muy buenas. Servicio a la mesa excelente, y eso que el salón estaba lleno. Muy buena relación precio calidad.',
  },
  {
    author: 'Marianela Juárez',
    stars: 5,
    date: 'julio de 2026',
    text: '¡Excelente la comida! ¡Riquísimo! Solo pongo 4 estrellitas porque me quedé con ganas de comer champiñones y no quedaban. Súper rápido, las pastas bien calentitas, súper abundantes, queso rallado y no los de bolsita. Todo un 10. Seguramente volveremos y recomendamos que los visiten.',
  },
  {
    author: 'Antonio Fernández',
    stars: 5,
    date: 'septiembre de 2026',
    text: 'Por primera vez fuimos con amigos a comer a este restaurant: simple, familiar, pero con una comida de excelencia, y empatía total de Guada, que nos atendió haciéndonos sentir de maravillas. El postre, un manjar: panqueque de manzana con helado de crema americana. No pueden dejar de probarlo. Recomendado y, por cierto, volveremos. ¡Gracias!',
  },
  {
    author: 'Gaby M',
    stars: 5,
    date: 'junio de 2026',
    text: 'Fuimos el finde pasado. La experiencia que tuvimos es excelente. Contarles que salir a cenar o almorzar y que la comida no sea rica es feo. Aquí se van a encontrar que todo es rico. Casero y excelente atención. También para destacar los precios: sigan así, La Vitto. Los felicito.',
  },
  {
    author: 'Melania Tibaldo',
    stars: 5,
    date: '2025',
    text: 'Pedí una lasaña triple y fue un acierto total: porción abundante, muy rica y se nota que es pasta casera. El lugar es pequeño pero acogedor, ideal para una comida tranquila. La atención fue amable y rápida. Todo a un muy buen precio. Un lugar para recomendar si andan por el lugar.',
  },
]
