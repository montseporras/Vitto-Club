# Prompt para Claude Code — Web de La Vitto (réplica exacta)

> Pegá todo este documento en Claude Code, en la raíz del repositorio donde está el proyecto **Vitto Club**.

---

## 0. Antes de escribir código

1. **Revisá toda la documentación y el código del proyecto Vitto Club** (README, docs, `package.json`, configuración, estructura de carpetas, componentes, estilos, tokens, convenciones de nombres, i18n, deploy). La web nueva se tiene que construir **con el mismo stack, las mismas librerías, la misma forma de estilar y las mismas convenciones** que ya usa Vitto Club. No introduzcas frameworks ni librerías nuevas si el proyecto ya resuelve eso (por ejemplo: si usa Tailwind, usá Tailwind; si usa CSS Modules, usá CSS Modules; si usa React Router/Next, seguí ese patrón).
2. Abrí el prototipo de referencia que acompaña este archivo: `index.html` (o `fuente/La Vitto v3.dc.html`). **Es la fuente de verdad**: todos los colores, tamaños, textos, tiempos y curvas de animación de este documento salen de ahí. Si hay alguna duda, el prototipo manda.
3. Proponé dónde vive la web dentro del repo (ruta pública `/` del sitio del restaurante, separada de la app del club) y una estructura de componentes antes de implementar.
4. Objetivo: **réplica exacta** visual y de comportamiento, en escritorio (≥1080px) y celular (390px).

---

## 1. Identidad visual

### Tipografías (Google Fonts)
- **Playfair Display** — 500, 600, 700, 800 + itálica 500/600. Títulos, nombres de platos, números grandes.
- **DM Sans** (opsz 9..40) — 400, 500, 600, 700, 800. Todo el resto.
- `-webkit-font-smoothing: antialiased`.

### Paleta
| Uso | Hex |
|---|---|
| Fondo crema (body) | `#FDF5EC` |
| Tinta principal | `#2B1A10` |
| Terracota (acento) | `#A94F27` |
| Terracota hover/pressed | `#8E3E1C` / `#7E3517` |
| Naranja cálido | `#E8913F` |
| Durazno claro (acentos sobre oscuro) | `#F2A877` |
| Durazno pálido | `#F2C9A8` |
| Dorado (puntos, estrellas) | `#FFD27A` |
| Marrón oscuro (secciones dark) | `#2B160B` |
| Marrón más oscuro (footer) | `#1E0E06` |
| Marrón medio | `#3A1D10` |
| Arena (sección Propuestas / Opinión) | `#F7E8D8` |
| Texto secundario claro | `#4A3426`, `#5A4232`, `#6A5242`, `#7A6255` |
| Texto secundario sobre oscuro | `#EAD3BF`, `#D9BFAA`, `#B99A84` |
| Bordes suaves | `#EBD9C6`, `#E3CDB8`, `#DCC6B2`, `#CDB39B` |
| Placeholder de imagen | `#F2E1CF` |
| Selección de texto | `#F2C9A8` |
| Estado abierto / cerrado | `#6FBF69` / `#E8913F` |

Degradado "shimmer" de botones del club: `linear-gradient(90deg,#A94F27 0%,#E8913F 25%,#A94F27 50%,#E8913F 75%,#A94F27 100%)` con `background-size:200% 100%`.

### Reglas globales
- `html { scroll-behavior: smooth }`, `*{box-sizing:border-box}`, `body{overflow-x:hidden}`.
- Links: `#A94F27`, hover `#7E3517`, sin subrayado.
- `button, a, article, figure` → al presionar (`:active`) `transform: scale(.97)`.
- Foco: `outline: 2px solid #E8913F; outline-offset: 3px` en `:focus-visible`.
- `-webkit-tap-highlight-color: transparent`.
- Contenedor: `max-width:1360px; margin:0 auto; padding-inline: clamp(16px,4vw,56px)`.
- Padding vertical de secciones: `clamp(80px,10vw,140px)`.
- Botones tipo píldora (`border-radius:999px`); tarjetas con radios 20–28px.
- Etiqueta de sección (kicker): 12px, 700, `letter-spacing:.22em`, mayúsculas, terracota (o `#F2A877` sobre oscuro), a veces precedida de una rayita de 28×2px `#E8913F`.
- H2 de sección: Playfair 600, `clamp(38px,4.8vw,72px)`, `line-height:1.02`, `letter-spacing:-.02em`; la segunda parte del título va en **itálica y color de acento**.
- Breakpoints: `wide` = ancho ≥ 1080px (nav de escritorio); `sm` = ancho < 720px (layouts de celular).

---

## 2. Sistema de animaciones

Se implementa con **Web Animations API** (`element.animate`) + un **IntersectionObserver** (threshold `0.12`, rootMargin `0px 0px -6% 0px`). Los elementos se marcan con `data-anim="tipo"`, `data-delay="ms"` opcional y `data-dur="ms"` opcional. Las animaciones de entrada se crean pausadas con `fill:'both'` y se disparan (`play()`) la primera vez que el elemento entra en pantalla; después se deja de observar. Curva base: `EASE = cubic-bezier(.2,.7,.2,1)`. Debe existir un flag global `motion` (por defecto `true`) que desactiva entradas y parallax, y hay que respetar `prefers-reduced-motion`. En la implementación final, usá la herramienta equivalente del stack de Vitto Club si ya existe (p. ej. Framer Motion), pero **con exactamente los mismos keyframes, duraciones y delays**.

| `data-anim` | Keyframes | Duración / opciones |
|---|---|---|
| `reveal` | `opacity 0, translateY(42px)` → `opacity 1, translateY(0)` | 950ms, EASE, al entrar en viewport |
| `rise` | `translateY(105%)` → `translateY(0)` (dentro de un wrapper `overflow:hidden`) | 1100ms, EASE — palabras del H1 |
| `zoom` | `opacity 0, scale(1.1), clip-path: inset(10% 8% 10% 8% round 28px)` → `opacity 1, scale(1), clip-path: inset(0 round 0)` | 1400ms, EASE — fotos |
| `marquee` | `translateX(0)` → `translateX(-50%)` (el contenido se duplica) | infinito, `data-dur` (38s, 60s, 70s, 30s, 45s); `data-dir="rev"` invierte; **hover baja la velocidad a 0.25×** |
| `kenburns` | `scale(1)` → `scale(1.12)` | 18s, infinito, alternate, ease-in-out — video del hero |
| `float` | `translateY(0)` → `translateY(-14px)` | `data-dur` o 3200ms, infinito, alternate, ease-in-out |
| `shimmer` | `background-position 0% 50%` → `200% 50%` | 3200ms, infinito, lineal |
| `pulse` | `scale(1), opacity .85` → `scale(2.6), opacity 0` | 1800ms, infinito, ease-out — puntitos "en vivo" |
| `spin` | `rotate(0)` → `rotate(360deg)` | 26s, infinito, lineal — círculos punteados y sello |
| `wiggle` | rotación 0 → -14° (6%) → 12° (12%) → -6° (18%) → 0 (24%) → quieto hasta 100% | 3200ms, infinito — ícono de regalo |
| `sheet` | `translateY(60px), opacity 0` → `none, opacity 1` | 480ms, EASE — modales al abrir |

Delays escalonados en listas: `índice × 90ms` (recompensas, destacados), `× 110ms` (propuestas), `(i % 4) × 80ms` (bento galería), `120 + i × 50ms` (menú celular), `0/100/200ms` (pasos del club).

### Comportamientos ligados al scroll (listener `scroll` pasivo)
- **Barra de progreso**: div fijo arriba (`height:3px; z-index:80`), degradado `#A94F27 → #E8913F`; `width = scrollY / (scrollHeight - innerHeight) × 100%`.
- **Parallax**: elementos con `data-parallax="factor"` → `translate3d(0, (centroDelPadre − centroDelViewport) × factor, 0)`. Factores: `0.12` (segunda foto de La casa), `-0.18` (video de Cocina, con el wrapper en `inset:-12% 0`).
- **Header auto‑ocultable**: si `scrollY < 120` siempre visible; si baja más de 6px desde la última posición → se oculta (`translateY(-110%)`); si sube más de 4px → aparece. Nunca se oculta con el menú móvil, la reserva o el modal del club abiertos. Transición `transform .45s EASE`.
- **Header sólido**: cuando `scrollY > 40` (o el menú está abierto): fondo `rgba(253,245,236,.92)`, `backdrop-filter: blur(12px)`, borde inferior `#EBD9C6`, tinta `#2B1A10` y logo terracota. Arriba de todo: transparente, tinta `#FDF5EC`, logo crema. Transición de fondo/borde .35s.
- **Botón flotante Vitto Club** (solo escritorio): aparece cuando `scrollY > 700` (opacity .4s + `translateY(24px → 0)` .5s EASE). Configurable con `showFloat`.
- Los `<video>` se fuerzan `muted` y `play()` al montar (autoplay, loop, playsinline).

---

## 3. Estructura de la página (en este orden)

### 3.1 Header (fijo, z-index 50)
- Izquierda: logo (`assets/logo-crema.png` / `logo-terracota.png`, 38px de alto) + "La Vitto" (Playfair 700, 22px) y debajo "COMIDAS Y CAFÉ" (10px, 600, `letter-spacing:.18em`, opacity .8).
- **Escritorio**: nav central 14px/500 con gap 26px → La casa · Propuestas · La carta · Galería · Recompensas · Visitanos. A la derecha: botón "Reservar" (contorno del color de tinta, hover `rgba(169,79,39,.12)`) y botón **Vitto Club** con degradado shimmer animado, sombra `0 8px 24px rgba(169,79,39,.45)`, ícono de regalo (Lucide "gift") en círculo blanco 22% con animación `wiggle`, y un punto dorado `#FFD27A` con borde blanco arriba a la derecha que hace `pulse`.
- **Celular**: solo un botón circular 42px con "☰" / "✕" que abre el menú.

### 3.2 Menú lateral / desplegable de celular
Panel `#2B160B`, alto `calc(100svh - 62px)`, scroll interno, padding 16px, gap 12px. Todos sus bloques entran con `reveal` escalonado:
1. Fila: estado del local (punto de color + "Abierto ahora"/"Cerrado" + detalle) y a la derecha "MENÚ" (10px, `#F2A877`).
2. Tarjeta **Vitto Club** (delay 60): degradado `135deg #D9844E → #A94F27`, radio 22px, grid `52px | 1fr | auto`, miniatura de la recompensa que rota en el hero, texto "Sumá puntos y canjeá · {recompensa}", flecha en círculo y un círculo punteado girando (`spin`).
3. Grilla 2 columnas de 6 tarjetas (min-height 118px, radio 20px, fondo `rgba(253,245,236,.05)`, borde `rgba(253,245,236,.12)`): número `01–06` en `#F2A877`, miniatura redonda 42px, título Playfair 19px y subtítulo 12px. Ítems: La casa (Nuestra historia) · Propuestas (Pizza libre y más) · Destacados (Lo más pedido) · La carta (Pastas, carnes, café) · Galería (Fotos del lugar) · Visitanos (Horarios y mapa). Delay `120 + i×50`. Tocar uno cierra el menú.
4. Botón crema "Reservar una mesa →" (delay 420).
5. Pie: "Ruta E-53 · La Granja" + píldoras "Instagram" y "Mapa" (delay 480).

### 3.3 Hero (`#inicio`)
- `min-height: max(640px, 100svh)`, fondo `#2B160B`. Video de fondo a pantalla completa con `kenburns`. Overlay vertical `rgba(30,14,6,.6) 0% → .15 30% → .25 55% → .9 100%`.
- Kicker con rayita: "La Granja · Sierras Chicas · Córdoba" (`#F2C9A8`).
- **H1** Playfair 600, `clamp(50px,8.6vw,136px)`, `line-height:.95`, `letter-spacing:-.03em`, max 12ch: "Comida casera, al pie de las *sierras.*" — **cada palabra en su propio wrapper con `overflow:hidden`** y animación `rise` con delays 100, 220, 340, 440, 540, 640, 760ms. "sierras." en itálica `#F2A877`.
- Bloque `reveal` (delay 900): párrafo descriptivo + botones "Reservar una mesa" (crema, hover sube 2px) y "Ver la carta" (contorno).
- **Tarjeta de recompensa rotativa** (cambia cada **3800ms** entre las 6 recompensas):
  - Escritorio (delay 1150): tarjeta 340px crema con `float`, "CANJEABLE EN VITTO CLUB" con punto `pulse`, contador "n / 6", miniatura 84px, nombre, puntos y botón "Canjear →".
  - Celular (delay 1000): tarjeta horizontal ancho completo `60px | 1fr | auto` con `float` y chip oscuro de puntos dorados.
- Fila inferior con borde superior: estado abierto/cerrado en vivo + link "Descubrí las recompensas ↓".

### 3.4 Cinta (ticker)
Franja terracota con bordes `#8E3E1C`, marquee 38s: frases en Playfair itálica 22px separadas por "✦" dorado: Pizza libre los viernes · Merienda buffet los domingos · Sumá puntos con Vitto Club · Pastas amasadas en casa · Menú del día de martes a viernes · Canjeá recompensas (lista duplicada).

### 3.5 Recompensas (`#recompensas`, fondo `#2B160B`)
- Círculo punteado de 520px girando arriba a la derecha.
- Kicker "Vitto Club · Recompensas", H2 "Tu próxima visita puede salir *con premio.*", párrafo.
- Controles: flechas ← → (52px, círculo con borde) que hacen `scrollBy` suave de `min(640, 80% del ancho)` y botón shimmer "Ser miembro →".
- Carrusel horizontal con `scroll-snap-type:x mandatory`, sin scrollbar, tarjetas `flex: 0 0 clamp(250px,24vw,300px)`: foto `aspect-ratio 4/4.2`, chip de puntos (oscuro/dorado) arriba a la izquierda, etiqueta opcional naranja arriba a la derecha (Más pedida / Viernes / Domingo), nombre Playfair 22px, descripción y pie "Canjear →". **Hover: `translateY(-8px) rotate(-.6deg)` + sombra grande**, .35s EASE. Click abre el modal del club con esa recompensa.
- Recompensas: Café con medialunas 300 · Postre casero 450 · Media docena de empanadas 700 · Plato de pastas caseras 1.000 · Pizza libre para uno 1.200 · Merienda buffet para dos 1.500 (formato `es-AR` + " pts").
- Fila de 3 beneficios con "★".

### 3.6 01 — Visitanos (`#visitanos`)
- Grid 2 columnas (`auto-fit, minmax(min(100%,440px),1fr)`): texto a la izquierda, foto 4/5 con `zoom` a la derecha.
- H2 "En la esquina de la *Ruta E-53.*", dirección, botones "Cómo llegar" (link a Google Maps) y "Reservar por WhatsApp".
- Sub-grid: **Horarios** (Lunes Cerrado · Martes a sábado 9:00–15:00 · 18:30–24:00 · Domingo 12:00–19:30) — **la fila del día actual se resalta en terracota y negrita**; **Medios de pago** y **Servicio**. Títulos 11px/800 con borde inferior 2px `#2B1A10`.
- Debajo: bloque **"Cómo encontrarnos"** con link "Abrir en Google Maps ↗" y un **iframe de Google Maps** embebido (alto `clamp(320px,42vw,480px)`, radio 28px), que marque La Vitto Comidas y Café, La Granja, Córdoba (link: https://share.google/rZ1LeVyxzQ2dv45V3).

### 3.7 02 — La casa (`#casa`)
- Texto: H2 "Un nombre que viene *de familia.*", dos párrafos de historia, fila de 3 datos con borde superior 2px: **+10** años en la cocina · **40** mesas · **50′** desde Córdoba Capital.
- Composición de fotos (alto `clamp(460px,52vw,680px)`): foto grande 68%×78% arriba a la izquierda (`zoom`), foto 52%×52% abajo a la derecha con borde crema de 8px, sombra y **parallax 0.12** (`zoom` delay 250), y un **sello circular** de 128px terracota que gira (`spin`) con texto en SVG `textPath` "HECHO EN CASA · HECHO EN CASA ·" y el logo en el centro.

### 3.8 Cocina (banda de video)
Alto `clamp(460px,78vh,760px)`, video con **parallax −0.18**, overlay horizontal oscuro → transparente. Kicker "Desde la cocina", H2 gigante `clamp(44px,7vw,112px)` "Amasado a mano, *todos los días.*", párrafo.

### 3.9 03 — Propuestas (`#propuestas`, fondo `#F7E8D8`)
Encabezado con H2 "Cada día, *algo distinto.*" y párrafo a la derecha. **Grid de 2 columnas en escritorio** (`minmax(min(100%,420px),1fr)`), 4 tarjetas blancas radio 26px: foto 16/10 con chip "cuándo", título Playfair 28px, descripción y línea de beneficio del club en terracota. Hover: sube 6px + sombra. Contenido: Menú del día (Martes a viernes) · Pizza libre (Viernes por la noche) · Merienda buffet (Domingos) · Para llevar (Todos los días).

### 3.10 04 — La carta (`#carta`)
- H2 "Lo de siempre, *hecho en casa.*" + **pestañas** (píldoras): Pastas caseras · Carnes · Milanesas · Empanadas y pizzas · Postres · Cafetería. Activa: fondo terracota/texto blanco; inactiva: blanco con borde `#DCC6B2`; hover sube 2px. En celular las pestañas no hacen wrap y scrollean horizontal a sangre (márgenes −16px).
- Dos columnas: **foto sticky** (`top:96px`, 4/5; en celular relativa y 4/3.6) donde las 6 fotos están apiladas y la activa hace **crossfade** (opacity .7s) + **escala 1.08 → 1** (1.2s EASE); chip crema con el nombre de la categoría.
- Columna de ítems: cabecera con nombre en Playfair itálica + nota, y 4 ítems numerados `01–04` (nombre Playfair 24px, descripción 15px). **Hover del ítem: padding-left 10px + fondo `#FBEFE2`.** Nota final sobre sugerencias del día.

### 3.11 Platos destacados (`#destacados`, fondo `#2B160B`)
Grid bento de 12 columnas, filas `clamp(150px,15vw,220px)`, `grid-auto-flow:dense`. Spans: [7×2], [5×1], [5×1], [6×1], [6×1]. En celular 1 columna (primera 3 filas, resto 2). Cada tarjeta: foto, degradado inferior oscuro, categoría, nombre (el primero más grande `clamp(32px,3.6vw,52px)`) y descripción. Click → **lightbox**.

### 3.12 Galería (`#galeria`)
- H2 "Así se vive *La Vitto.*" + link "Seguinos en Instagram →" con borde inferior.
- Bento de 12 columnas, filas `clamp(80px,8.5vw,120px)`, spans: [6×4], [3×2], [3×2], [3×2], [3×2], [4×3], [4×3], [4×3], [5×2], [7×2]. Celular: 2 columnas (cada tercera foto 2×3, resto 1×2). Cada figura entra con `zoom`. Click → lightbox.
- **Lightbox**: overlay fijo `rgba(20,9,3,.92)`, z-index 75, imagen `max-height:78vh` contain, pie con nombre y "n / total", flechas ← → (navegación circular), botón "Cerrar ✕", click afuera cierra.

### 3.13 Galería en cinta
Dos filas de marquee de fotos: fila A 60s hacia la izquierda (tarjetas `clamp(240px,24vw,340px)` × `clamp(180px,17vw,240px)`), fila B 70s en sentido inverso (cuadradas `clamp(200px,20vw,280px)`). Radio 22px. Hover desacelera.

### 3.14 05 — Espacios (`#espacios`)
H2 "Dos salones, *una misma mesa.*". Dos figuras 3/2 (`reveal` + `zoom`, la segunda con delay 150): El salón (Interior) y La galería (Exterior cerrado), con descripción.

### 3.15 06 — Vitto Club (`#club`)
- Fondo `linear-gradient(160deg,#3A1D10 0%,#2B160B 60%)` con un halo radial naranja que flota (`float` 5000ms) abajo a la izquierda.
- Izquierda: H2 "Hacete miembro. *Cada visita suma.*", párrafo, 3 tarjetas de nivel (Bronce `#C98A5A`, Plata `#C9C4BE`, Oro `#E8B54A`; hover sube 4px), lista de 3 pasos numerados con borde superior (Creá tu cuenta · Sumá con cada consumo · Canjeá recompensas), botones "Quiero ser miembro de Vitto Club →" (shimmer) y "Ya soy miembro · Ingresar" (link a la app).
- Derecha: **mockup interactivo del celular de la app** (380px, radio 40px, borde 8px `#1A0C05`, `float` 4200ms): "¡Hola, Lucía!", puntos, nivel con **barra de progreso animada** (width .7s EASE), "Misión del mes" con contador "x / 3" y botón **"Simular una visita · +125 pts"** que suma puntos (empieza en 450; al pasar 1400 vuelve a 450). Niveles: Bronce 0–300, Plata 300–800, Oro 800–1500.

### 3.16 07 — Tu opinión (`#opinion`, fondo `#F7E8D8`)
H2 "Contale al mundo *cómo te fue.*", párrafo sobre la importancia de las reseñas en Google, botón **"Dejar mi opinión"** (link externo, configurable — hoy `#`) + "Te lleva menos de un minuto.". A la derecha: 2 tarjetas blancas numeradas (Ayudás a otros a encontrarnos · Nos ayudás a mejorar) y una tarjeta oscura a lo ancho con ★★★★★ dorado. Entradas `reveal` 100/200/300.

### 3.17 Cierre Vitto Club (fondo `#A94F27`)
Marquee de fondo con "Vitto Club ✦" gigante (`clamp(120px,16vw,240px)`, opacity .14, 30s). Kicker dorado, H2 "Sumate y empezá a sumar puntos hoy." y botón crema "Ser miembro de Vitto Club →" (hover `translateY(-3px) scale(1.02)`).

### 3.18 Footer (fondo `#1E0E06`)
1. Fila superior (borde inferior sutil): logo crema 64px + frase "Comida casera, al pie de *las sierras.*" | tarjeta Vitto Club (fondo `rgba(253,245,236,.05)`, radio 24px) con texto y botón shimmer "Ser miembro →".
2. Cuatro columnas: **Explorar** (links internos) · **Horarios** · **Visitanos** (dirección + Cómo llegar) · **Contacto** (Reservas por WhatsApp, Instagram, Facebook, Vitto Club en dorado). Títulos 11px/800 `#F2A877`.
3. Medios de pago como píldoras con borde: Efectivo · QR · Transferencia · Débito y crédito.
4. Marquee gigante "La Vitto ✦ Comidas y Café ✦" (`clamp(90px,15vw,220px)`, color `rgba(242,168,119,.14)`, 45s).
5. Barra legal: "© 2026 La Vitto Comidas y Café · Todos los derechos reservados" + Términos de Vitto Club · Privacidad · Volver arriba ↑.

---

## 4. Modales e interacciones

### Modal Vitto Club (login/registro)
- Se abre desde cualquier CTA del club o al tocar una recompensa. Backdrop `rgba(43,22,11,.6)` + `blur(6px)`, z-index 70, animación `sheet`. Click afuera o "Cerrar ✕" cierra.
- Cabecera con degradado terracota, círculo punteado girando, logo + "Vitto Club".
- Si viene de una recompensa: título "Iniciá sesión para canjear", tarjeta con miniatura, nombre y puntos, texto personalizado. Si no: "Hacete miembro de Vitto Club".
- 3 beneficios con ✓, botón shimmer "Iniciar sesión en Vitto Club →" y botón secundario "Todavía no tengo cuenta →" (ambos al `clubUrl`, por defecto `https://vittoclub.app` → **conectarlo con las rutas reales de login/registro de Vitto Club**).
- **Celular**: se presenta como bottom sheet (alineado abajo, sin padding, radio `28px 28px 0 0`). **Escritorio**: centrado, radio 26px.

### Modal de reserva por WhatsApp
- Campos: Nombre, Fecha (`min` = hoy en hora de Argentina), Personas (− / + entre 1 y 20), Turno (píldoras: Mediodía/Noche; **los domingos Mediodía/Merienda**), Comentario opcional.
- Validaciones: nombre obligatorio, fecha obligatoria, **los lunes está cerrado** → mensaje de error en `#B3261E`.
- Al enviar abre `https://wa.me/{NUMERO}?text=...` con el mensaje armado ("Hola La Vitto, soy X. Quiero reservar una mesa para N personas, día dd/mm, turno ...") y muestra pantalla de "¡Gracias, {nombre}!". Número pendiente (placeholder `5493543000000`).
- Mismo comportamiento bottom-sheet/centrado que el modal del club.

### Estado "Abierto ahora" en vivo
Calculado con la hora de Argentina (UTC−3), se actualiza cada 60s. Horarios en minutos: Dom 12:00–19:30; Lun cerrado; Mar–Sáb 9:00–15:00 y 18:30–24:00. Muestra "Abierto ahora · hasta las HH:MM" (punto verde) o "Cerrado · abrimos hoy/mañana/el {día} a las HH:MM" (punto naranja).

### Feedback táctil
Todos los botones, links, tarjetas y figuras escalan a .97 al presionar. Hovers según cada sección (ver arriba).

---

## 5. Contenido pendiente (dejarlo configurable)
- Número de WhatsApp real.
- Links reales de Instagram y Facebook.
- Link directo para dejar reseña en Google.
- Carta real con precios.
- Niveles, recompensas y puntos reales → **idealmente leerlos de la misma fuente de datos/API de Vitto Club**.
- Fotos y videos reales del restaurante (hoy son placeholders de Unsplash/Mixkit; mantener los mismos recortes y proporciones).
- Páginas de Términos y Privacidad.

## 6. Criterios de aceptación
- Comparar lado a lado con `index.html` en 1440px, 1080px y 390px: mismos espaciados, tamaños, colores, orden y textos.
- Todas las animaciones de la sección 2 presentes con los mismos tiempos, curvas y delays.
- Header que se oculta/aparece, barra de progreso, parallax, marquees que desaceleran al hover, carrusel con flechas, pestañas de carta con crossfade, lightbox, ambos modales y simulador de puntos funcionando.
- Sin scroll horizontal en celular. Lighthouse de accesibilidad ≥ 90 y `prefers-reduced-motion` respetado.
