/*
 * Contenido de la web, igual al prototipo (fuente/La Vitto v3.dc.html). Pendiente (PROMPT §5):
 * carta real, y niveles y puntos reales de Vitto Club. Las recompensas ya son las reales
 * (data/rewards.ts).
 */
import { SITE } from '@/config/site'
import type { PhotoKey } from './photos'

type PhotoK = PhotoKey

export type MenuCategory = {
  label: string
  note: string
  key: PhotoK
  items: [name: string, description: string][]
}

// Una selección de la carta del restaurante (Carta La Vitto.pdf), con sus mismas secciones, sin café,
// desayunos ni brunch (pedido de Denise). Sin precios:
// la carta completa con precios está en los botones "Carta digital" y "Carta para llevar".
export const MENU: MenuCategory[] = [
  {
    label: 'Entradas',
    note: 'Para empezar',
    key: 'cartaEntradas',
    items: [
      ['Empanadas', 'Consultá la disponibilidad del día.'],
      ['Tortilla de papas rellena', 'Rellena con jamón y queso.'],
      ['Pizzeta', 'Muzza o especial.'],
      ['Lengua a la vinagreta', 'La clásica de la casa.'],
    ],
  },
  {
    label: 'Tablas',
    note: '"Comen 2, pican 3"',
    key: 'cartaTablas',
    items: [
      [
        'Tabla Vitto',
        'Escabeche de berenjena, lengua a la vinagreta, aros de cebolla, nuggets de pollo, milanesas de carne y papas noisette. También en opción vegetariana.',
      ],
      [
        'Tabla de fiambres',
        'Salame de la colonia, jamón cocido y crudo, queso fontina, panceta, bondiola, roquefort, escabeche de berenjenas y aceitunas.',
      ],
      ['Picada alemana', '3 variedades de salchicha alemana, chucrut, papas fritas, salsita alemana y panceta dorada.'],
      ['Rabas o langostinos', 'Con papas fritas o noisette.'],
    ],
  },
  {
    label: 'Milanesas',
    note: 'De ternera o de pollo, con guarnición',
    key: 'cartaMilanesas',
    items: [
      ['Milanesa napolitana', 'Salsa de tomate, jamón cocido, tomate, muzzarella y, si querés, ajo fresco.'],
      ['Milanesa a caballo', 'Con 2 huevos fritos.'],
      ['Milanesa 4 quesos', 'Salsa de tomate, muzzarella, roquefort, cheddar y reggianito.'],
      ['Milanesa crudo y rúcula', 'Salsa de tomate, muzzarella, jamón crudo y rúcula fresca.'],
      ['Milanesa Vitto', 'Salsa de tomate, muzzarella, panceta, cheddar y huevo revuelto.'],
    ],
  },
  {
    label: 'Pastas',
    note: 'Con salsa mixta, crema o fileto',
    key: 'cartaPastas',
    items: [
      ['Lasagna triple', 'Rellena de espinaca, jamón, queso y bolognesa.'],
      ['Sorrentinos de osobuco', 'Caseros, con la salsa que elijas.'],
      ['Sorrentinos de panceta y ciruela', 'Caseros, con la salsa que elijas.'],
      ['Canelones de verdura', 'Con la salsa que elijas.'],
      ['Tallarines o ñoquis', 'Con fileto, crema o mixta.'],
    ],
  },
  {
    label: 'Pizzas caseras',
    note: 'Enteras o media pizza',
    key: 'cartaPizzas',
    items: [
      ['Muzza', 'Salsa de tomate y muzzarella.'],
      ['Fugazzeta', 'Salsa de tomate, muzzarella y cebollas caramelizadas.'],
      ['Napolitana', 'Salsa de tomate, muzzarella, tomate, jamón cocido y, si querés, ajo fresco.'],
      ['Crudo y rúcula', 'Salsa de tomate, muzzarella, jamón crudo y rúcula fresca.'],
      ['Pizza bomba', 'Salsa de tomate, muzzarella, papas fritas y huevos fritos.'],
    ],
  },
  {
    label: 'De mar',
    note: 'Con guarnición y salsa sugerida',
    key: 'cartaDeMar',
    items: [
      ['Salmón rosado', 'Con guarnición y una salsa sugerida.'],
      ['Trucha a la plancha', 'Con guarnición y una salsa sugerida.'],
      ['Crocante de merluza a las finas hierbas', 'Con guarnición.'],
      ['Sorrentinos de langostinos', 'Con crema al pimentón ahumado o crema al limón.'],
    ],
  },
  {
    label: 'Sándwiches',
    note: 'Clásicos y otras opciones',
    key: 'lomitoCaja',
    items: [
      ['Lomo completo', 'Mayo de la casa, jamón, queso, huevo, lechuga y tomate.'],
      ['Lomo Vitto', 'Mayo de la casa, panceta, cheddar y huevo revuelto.'],
      ['Hamburguesa Vitto', 'Mayo de la casa, panceta, cheddar y huevo revuelto.'],
      ['Sándwich de milanesa', 'En pan árabe, con jamón, queso, huevo, lechuga y tomate. Con guarnición.'],
    ],
  },
  {
    label: 'Saludable',
    note: 'Veggie y ensaladas',
    key: 'cartaSaludable',
    items: [
      [
        'Hamburguesa veggie al plato',
        'Doble medallón con guarnición: batata y curry, espinaca, lentejas, hongos o brócoli.',
      ],
      ['Ensalada césar', 'Lechuga, pollo grillado, tomate, crutones, salsa césar y lonjas de queso.'],
      ['Ensalada de atún', 'Hojas verdes, atún natural, tomates secos, olivas negras y morrón asado.'],
      ['Ensalada tibia', 'Verduras salteadas con arroz o fideos.'],
    ],
  },
  {
    label: 'Infantil',
    note: 'Menores de 8 años',
    key: 'cartaInfantil',
    items: [
      ['Milanesa con guarnición', 'De carne o de pollo. Incluye postre y bebida.'],
      ['Nuggets de pollo con guarnición', 'Incluye postre y bebida.'],
      ['Pasta', 'Consultá la disponibilidad. Incluye postre y bebida.'],
    ],
  },
  {
    label: 'Postres',
    note: 'Postres y delicias',
    key: 'cartaPostres',
    items: [
      ['Brownie con helado', 'Crema chantilly, helado de americana y ganache de chocolate.'],
      ['Flan casero', 'Con dulce de leche o crema.'],
      ['Panqueques con manzana caramelizada', 'Con nueces, crema chantilly y helado de americana.'],
      ['Tiramisú', 'En copa.'],
      ['Postre criollo', 'Higos, zapallos y batatas en almíbar con queso criollo.'],
    ],
  },
]

// Sin aclaraciones de puntos: todos los consumos suman en Vitto Club (pedido de Denise).
export const PROPOSALS: { key: PhotoK; alt: string; when: string; title: string; body: string }[] = [
  {
    key: 'menuEjecutivo',
    alt: 'Plato del menú ejecutivo',
    when: 'Martes a viernes',
    title: 'Menú ejecutivo',
    body: 'Una propuesta distinta cada mediodía, casera y abundante.',
  },
  {
    key: 'pizzaLibre',
    alt: 'Pizzas caseras de La Vitto',
    when: 'Viernes por la noche',
    title: 'Pizza libre',
    body: 'Pizzas de la casa sin límite, para venir con amigos o en familia.',
  },
  {
    key: 'meriendaBuffet',
    alt: 'Mesa de la merienda buffet',
    when: 'Domingos',
    title: 'Merienda buffet',
    body: 'Los domingos disfrutá de nuestra merienda buffet, con variedad de cosas ricas, cascada de chocolate y la primera infusión incluida.',
  },
  {
    key: 'paraLlevar',
    alt: 'Lomito con papas fritas en su caja para llevar',
    when: 'Todos los días',
    title: 'Para llevar',
    body: 'Viandas y platos de la carta para retirar en el mostrador.',
  },
]

/**
 * Platos destacados, con su lugar en el bento de 12 columnas [columnas, filas]. Con `video`, el plato
 * muestra ese video (sin sonido y en bucle) en lugar de la foto; la foto queda para quien pidió menos movimiento.
 */
export const DISHES: {
  key: PhotoK
  video?: { src: string; poster: string }
  category: string
  name: string
  description: string
  span: [number, number]
}[] = [
  // De la carta real (Carta La Vitto.pdf), con las fotos que eligió Denise. La milanesa Vitto, los
  // sorrentinos de langostinos y el salmón no tenían foto: se cambiaron por los panqueques, las milanesas
  // y las rabas.
  {
    key: 'destacadoLasagna',
    category: 'La más pedida',
    name: 'Lasagna triple con bolognesa',
    description: 'Rellena de espinaca, jamón, queso y bolognesa. Casera y abundante.',
    span: [7, 2],
  },
  {
    key: 'destacadoPanqueques',
    category: 'Postres',
    name: 'Panqueques con manzana caramelizada',
    description: 'Con nueces, crema chantilly y helado de americana.',
    span: [5, 1],
  },
  {
    key: 'destacadoMilanesa',
    category: 'Milanesas',
    name: 'Especialidad de milanesas',
    description: 'En la foto, la de crudo y rúcula: salsa de tomate, muzzarella, jamón crudo y rúcula fresca.',
    span: [5, 1],
  },
  {
    key: 'lomo',
    video: SITE.lomoVideo,
    category: 'Sándwiches',
    name: 'Lomo completo',
    description: 'Bien grande y con papas fritas: mayo de la casa, jamón, queso, huevo, lechuga y tomate.',
    span: [6, 1],
  },
  {
    key: 'destacadoRabas',
    category: 'Entradas',
    name: 'Rabas',
    description: 'Con papas fritas o noisette.',
    span: [6, 1],
  },
]

/**
 * Fotos de la comunidad La Vitto y del equipo (las mandó Denise). `ratio` es
 * ancho / alto de la foto, para mostrarla con su forma (vertical u horizontal) sin recortarla. El texto se usa
 * en la vista grande y para lectores de pantalla; no lleva nombres de personas.
 */
type CommunityPhoto = { key: PhotoK; caption: string; ratio: number }
const COMMUNITY: CommunityPhoto[] = [
  { key: 'comunidad1', caption: 'Día de la Abuela: la abuela con más onda', ratio: 720 / 1280 },
  { key: 'comunidad8', caption: 'Nuestro equipo en la entrada de La Vitto', ratio: 720 / 1280 },
  { key: 'comunidad10', caption: 'Una merienda entre amigas', ratio: 1600 / 1200 },
  { key: 'comunidad4', caption: 'Un cumpleaños número 19, con torta y vela', ratio: 720 / 1280 },
  { key: 'comunidad13', caption: 'Día del Padre en familia', ratio: 1086 / 1448 },
  { key: 'comunidad3', caption: 'Día de la Abuela: la abuela más dulce', ratio: 720 / 1280 },
  { key: 'comunidad9', caption: 'Un cumpleaños en familia, con dos tortas', ratio: 960 / 1280 },
  { key: 'comunidad6', caption: 'Una mesa larga de amigos en el salón', ratio: 720 / 1280 },
  { key: 'comunidad14', caption: 'Día del Padre: una mesa larga en el salón', ratio: 1023 / 1537 },
  { key: 'comunidad7', caption: 'Un cumpleaños entre amigas', ratio: 720 / 1280 },
  { key: 'comunidad11', caption: 'Un festejo de 15 con amigos', ratio: 960 / 1280 },
  { key: 'comunidad2', caption: 'Día de la Abuela: la abuela con más onda', ratio: 720 / 1280 },
  { key: 'comunidad12', caption: 'Un brindis en la mesa', ratio: 900 / 1600 },
  { key: 'comunidad15', caption: 'Día del Padre: el banco más confiable', ratio: 900 / 1600 },
  { key: 'comunidad17', caption: 'Día del Padre: papá y su hija', ratio: 1086 / 1448 },
  { key: 'comunidad5', caption: 'Día de la Abuela: la abuela más dulce', ratio: 720 / 1280 },
  { key: 'comunidad16', caption: 'Día del Padre en familia', ratio: 900 / 1600 },
  {
    key: 'comunidad19',
    caption: 'Día del Padre: el banco más confiable y el que arregla todo con alambre',
    ratio: 1086 / 1448,
  },
  { key: 'comunidad18', caption: 'Día del Padre: el mejor papá del mundo', ratio: 899 / 1600 },
  { key: 'comunidad20', caption: 'Día del Padre: el papá más divertido', ratio: 1086 / 1448 },
  { key: 'comunidad25', caption: 'Un encuentro de amigas en el salón', ratio: 1280 / 720 },
  { key: 'comunidad21', caption: 'Día del Padre en la galería', ratio: 1086 / 1448 },
  { key: 'comunidad27', caption: 'Nuestro equipo en el Día de la Madre', ratio: 960 / 1280 },
  { key: 'comunidad30', caption: 'Un cumpleaños número 70 entre amigos', ratio: 720 / 1280 },
  { key: 'comunidad22', caption: 'Día del Padre: mi héroe favorito', ratio: 1086 / 1448 },
  { key: 'comunidad28', caption: 'Un brindis en familia en el salón', ratio: 960 / 1280 },
  { key: 'comunidad26', caption: 'Nuestro equipo recibiendo visitas en la entrada', ratio: 900 / 1600 },
  { key: 'comunidad23', caption: 'Día del Padre: el papá más copado', ratio: 1086 / 1448 },
  { key: 'comunidad29', caption: 'Un festejo con flores en el salón', ratio: 960 / 1280 },
  { key: 'comunidad24', caption: 'Día del Padre con un cafecito', ratio: 1086 / 1448 },
]

/**
 * Las fotos se reparten entre la galería y las dos cintas de abajo (pedido de Denise): estas 10 van en el
 * carrusel de "Así se vive La Vitto", que se puede abrir en grande; las otras se alternan entre las cintas.
 */
const CAROUSEL_KEYS: PhotoK[] = [
  'comunidad8',
  'comunidad10',
  'comunidad25',
  'comunidad1',
  'comunidad6',
  'comunidad27',
  'comunidad4',
  'comunidad28',
  'comunidad13',
  'comunidad30',
]
export const GALLERY = COMMUNITY.filter((p) => CAROUSEL_KEYS.includes(p.key))
const STRIPS = COMMUNITY.filter((p) => !CAROUSEL_KEYS.includes(p.key))
export const STRIP_A = STRIPS.filter((_, i) => i % 2 === 0)
export const STRIP_B = STRIPS.filter((_, i) => i % 2 === 1)

export const TICKER = [
  'Pizza libre los viernes',
  'Merienda buffet los domingos',
  'Sumá puntos con Vitto Club',
  'Pastas caseras',
  'Menú ejecutivo de martes a viernes',
  'Canjeá recompensas',
]

export const NAV_LINKS: { label: string; href: string }[] = [
  { label: 'Recompensas', href: '#recompensas' },
  { label: 'Visitanos', href: '#visitanos' },
  { label: 'La casa', href: '#casa' },
  { label: 'Propuestas', href: '#propuestas' },
  { label: 'La carta', href: '#carta' },
  { label: 'Comunidad', href: '#galeria' },
  { label: 'Eventos', href: '#eventos' },
]

/**
 * Tarjetas del menú lateral, en el orden en que aparecen las secciones en la página (pedido de Denise).
 * Cada una lleva una foto de su propia sección; Tu opinión, que no tiene fotos, lleva
 * una estrella y no lleva número. Vitto Club no va acá: es la tarjeta naranja de abajo. Los números (01 a 08)
 * son los mismos que tienen las secciones en la página.
 */
export const MOBILE_NAV: { label: string; href: string; hint: string; key?: PhotoK; icon?: 'star' }[] = [
  { label: 'Visitanos', href: '#visitanos', hint: 'Horarios y mapa', key: 'exterior' },
  { label: 'La casa', href: '#casa', hint: 'Nuestra historia', key: 'casaFamilia' },
  { label: 'Propuestas', href: '#propuestas', hint: 'Pizza libre y más', key: 'pizzaLibre' },
  { label: 'La carta', href: '#carta', hint: 'Pastas, carnes, café', key: 'cartaPastas' },
  { label: 'Destacados', href: '#destacados', hint: 'Lo más pedido', key: 'destacadoMilanesa' },
  { label: 'Comunidad', href: '#galeria', hint: 'Así se vive La Vitto', key: 'comunidad25' },
  { label: 'Espacios', href: '#espacios', hint: 'El salón y la galería', key: 'salon' },
  { label: 'Eventos', href: '#eventos', hint: 'Celebraciones', key: 'evento1' },
  { label: 'Tu opinión', href: '#opinion', hint: 'Dejanos tu reseña', icon: 'star' },
]

/** Niveles de la demo del club (Bronce 0–300, Plata 300–800, Oro 800–1500). */
export const LEVELS = [
  { name: 'Bronce', color: '#C98A5A', description: 'Desde tu primera visita', from: 0, goal: 300 },
  { name: 'Plata', color: '#C9C4BE', description: 'Más recompensas', from: 300, goal: 800 },
  { name: 'Oro', color: '#E8B54A', description: 'Beneficios exclusivos', from: 800, goal: 1500 },
]

export const CLUB_STEPS = [
  {
    title: 'Creá tu cuenta 100% gratis',
    body: 'Desde la app o en caja, con tu documento y tu mail. El primer consumo trae puntos de bienvenida. No se cobra nada, ni ahora ni después.',
  },
  { title: 'Sumá con cada consumo', body: 'Los puntos se acreditan solos y te hacen subir de nivel.' },
  { title: 'Canjeá recompensas', body: 'Elegís en la app y mostrás tu código único en el mostrador.' },
]

export const HOURS_ROWS: [days: string, time: string][] = [
  ['Lunes', 'Cerrado'],
  ['Martes a viernes', '9:00–15:00 · 18:30–24:00'],
  ['Sábado', '9:00–24:00'],
  ['Domingo', '12:00–19:30'],
]

/*
 * Eventos: textos de Denise (05/12/2026). Las fotos son de eventos reales del restaurante (Drive).
 */
export const EVENT_TYPES = [
  'Cumpleaños',
  'Bautismos',
  'Comuniones',
  'Aniversarios',
  'Reuniones familiares',
  'Encuentros de trabajo',
  'Fiestas de fin de año',
]

export const EVENT_FORMATS: { title: string; body: string }[] = [
  {
    title: 'Almuerzos',
    body: 'Una linda oportunidad para reunirse alrededor de la mesa y disfrutar de nuestras propuestas gastronómicas.',
  },
  {
    title: 'Cenas',
    body: 'Compartí una noche especial con buena comida, algo rico para brindar y la calidez de La Vitto.',
  },
  {
    title: 'Pizza libre',
    body: 'Una propuesta ideal para disfrutar entre amigos, en familia o con grupos que buscan compartir una noche diferente.',
  },
  {
    title: 'Buffet y meriendas',
    body: 'Una opción especial para encuentros durante la tarde, con variedad de cosas ricas y nuestra propuesta de merienda buffet con cascada de chocolate.',
  },
  {
    title: 'Catering y eventos privados',
    body: 'También contamos con propuestas para eventos especiales. Podemos conversar sobre el menú y los detalles de tu encuentro para encontrar una opción que se adapte a lo que estás buscando. Además, hacemos el catering de eventos fuera del restaurante: nos encargás la comida y te la tenemos lista para que la retires.',
  },
]

export const EVENT_HELP = [
  'Propuestas de menú adaptadas a cada ocasión.',
  'Espacios para grupos grandes y pequeños.',
  'Acompañamiento con los detalles de la ambientación.',
  'Opciones gastronómicas y bebidas para compartir.',
]

/** Fotos de eventos que mandó Denise. El texto es solo para lectores de pantalla: no se ve sobre la foto. */
export const EVENT_PHOTOS: { key: PhotoK; caption: string }[] = [
  { key: 'evento1', caption: 'Mesa larga decorada con flores' },
  { key: 'evento2', caption: 'Tartaletas de roquefort y morrón' },
  { key: 'evento3', caption: 'Arrollados y bocados para compartir' },
  { key: 'evento4', caption: 'Tartaletas servidas en la mesa' },
  { key: 'evento5', caption: 'Centro de mesa con flores secas y vela' },
  { key: 'evento6', caption: 'Centro de mesa con eucalipto y luces' },
  { key: 'evento7', caption: 'Plato de entradas para el evento' },
  { key: 'evento8', caption: 'Tartaletas y bocados con jamón crudo' },
  { key: 'evento9', caption: 'Panera de la casa' },
  { key: 'evento10', caption: 'Pollo relleno con puré y vegetales' },
]

export const PAYMENT_METHODS = ['Efectivo', 'QR', 'Transferencia', 'Débito y crédito']
