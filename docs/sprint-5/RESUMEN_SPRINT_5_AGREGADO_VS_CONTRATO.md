# Sprint 5: qué se hizo, qué se agregó fuera del contrato y qué falta

> **Para qué es este archivo.** Cruza el contrato (`API_CONTRACT_SPRINT_5.md` v3), las historias
> (`HISTORIAS_SPRINT_5.md`) y lo que hay en `develop`.
> **Actualizado el 03/12/2026** contra `develop` (`e8ef93c`) más los cambios de cierre de ese día, con tests y un recorrido en el navegador.
> La versión anterior (17/11) quedó superada. No es fuente de verdad.

---

## 1. Resumen

1. **Las historias del Sprint 5 están en `develop`**, backend y frontend: Misiones (US-28 a US-33), Notificaciones y
   promociones (US-14, US-15, US-47 a US-50), foto de la recompensa (US-34), Estadísticas y PDF (US-51 a US-55),
   beneficios de los niveles, foto de perfil, cuenta del cliente y CI.
2. **Verificación:** 2176 tests unitarios y 1354 e2e pasan; lint y build de las dos capas pasan.
3. **Recorrido en el navegador:** flujos principales de Administrador, Cajero y Cliente contra el backend real, con
   las fotos y los correos simulados. Cloudinary y Resend reales se probaron aparte el 02/12.
4. **Falta** (sección 4): el despliegue, un dominio para los correos y documentos.

---

## 2. Estado ítem por ítem

| Ítem | Qué es | Estado |
|---|---|---|
| BASE-5 | Modelo y módulos base | ✅ |
| ARRASTRE-S4 | Cierre del Sprint 4 | ✅ |
| US-14 | Mensajes automáticos e historial | ✅ |
| US-15, US-49 | Promociones: ahora, programadas y envío | ✅ |
| US-28 a US-33 | Misiones: catálogo, avance, reclamo, fin de mes y consultas | ✅ |
| US-34 | Foto de la recompensa, también en los canjes | ✅ |
| US-47, US-48, US-50 | Avisos de vencimiento, cumpleaños y misiones | ✅ |
| US-51 a US-55 | Estadísticas y reporte PDF | ✅ |
| FOTO-PERFIL | Foto de perfil del Cliente | ✅ |
| NIV-BEN | Beneficios de los niveles | ✅ |
| CTA-CLI | Cuenta de acceso del cliente | ✅ |
| CI | GitHub Actions | ✅ |

---

## 3. Lo que se agregó y NO estaba en el contrato

### 3.1 Vista del Cliente: rediseño "App Fidelización V2" (`91861ee`, `11fcf79`)

El contrato solo pedía la pestaña Misiones, el beneficio del nivel y la foto. Se rehízo toda la vista del
Cliente:

| Pantalla nueva | Qué tiene |
|---|---|
| **Navegación** | 4 secciones (Inicio, Mis canjes, Recompensas, Mi perfil). Barra fija abajo en celular y barra de arriba desde tablet |
| **Inicio** | Saludo con saldo y nivel (`GreetingCard`, medalla de nivel), carrusel de promos, 4 recompensas en 2 filas |
| **Mis canjes** | Misiones del mes (2, con "Ver todas"), últimos canjes, ventana con el código en grande al tocar un canje Confirmado |
| **Historial** | Consumos y Canjes en pestañas, con filas chicas que se abren y filtros detrás de un botón |
| **Recompensas** | Listado con buscador y panel de filtros (me alcanzan, vencen pronto, más canjeadas, más recientes) y **pantalla de detalle** con "Canjear recompensa" |
| **Mis misiones** | Página propia (`MissionsPage`) |
| **Detalle de promo** | `/mi-cuenta/promos/:slug` (`PromotionPage`) |

### 3.2 Mi perfil, ahora dividido en secciones

Antes era una sola pantalla. Ahora hay un menú con subpantallas (`CUSTOMER_PATHS`):

| Sección | Ruta | Qué tiene |
|---|---|---|
| **Mi perfil** | `/mi-cuenta/perfil` | Foto, nombre y correo, y el menú. Al final, "Cerrar sesión" |
| **Mis datos** | `/perfil/datos` | Datos fijos, contacto editable y cambio de contraseña (con requisitos con tilde en vivo y fecha de nacimiento en tres campos) |
| **Mi nivel** | `/perfil/nivel` | Nivel con progreso y beneficios, saldo, próximos vencimientos y movimientos de puntos |
| **Notificaciones** | `/perfil/notificaciones` | Pantalla **informativa**: cuenta qué avisos llegan por correo y a qué mail. Sin interruptores (el contrato no tiene preferencias del Cliente) |
| **Ayuda** | `/perfil/ayuda` | Preguntas frecuentes con las reglas del programa |

### 3.3 Contacto por WhatsApp

- Botón **"Consultas y reservas"** en el encabezado de cada pantalla del Cliente y **"Consultanos por WhatsApp"**
  en Ayuda (`lib/contact.ts`). El mensaje sale escrito con el nombre del cliente ("Hola, soy {nombre} y me
  gustaría...").
- No necesita backend: es un enlace a `wa.me`.

### 3.4 Carrusel y detalle de promos del local (fijas)

- `PromoCarousel` en el Inicio (pasa solo cada 8 segundos, se desliza sin fin) y `PromotionPage` con el detalle.
- Las promos están **escritas en el código** (`lib/promotions.ts`): pizza libre (viernes) y merienda buffet
  (domingos).
- ⚠️ **Choca con el contrato:** S5-36 dice que no hay tarjeta de promociones para el Cliente. El propio archivo
  lo aclara y dice que se reemplaza por una llamada si el equipo suma un endpoint.

### 3.5 Flujo de cierre de sesión y pantalla de carga (`8650314`, `9ce5124`, `d4c4d92`)

- Cierre de sesión **con confirmación, pantalla de "guardando" y pantalla de despedida** (`LoggedOutPage`,
  `logout-copy.ts`). Documentado.
- **Pantalla de carga animada** al iniciar sesión (`LoginLoading`).
- Logo con isotipo nuevo (`logo-vitto-iso.png`).

### 3.6 Componentes y comportamiento nuevos en toda la app (`8b4443d`, `892501d`, `392db6d`, `77219ee`)

| Qué | Dónde se ve |
|---|---|
| **Aviso "Tenés cambios sin guardar"** (Volver a la edición / Salir sin guardar) al cerrar con la cruz, Cancelar o Escape | Recompensas, clientes, empleados, ajuste de puntos, mensajes automáticos y envío de promociones |
| **Eliminar con deshacer** (envío diferido de 5 s, toast con acción) | Recompensas y clientes |
| **Menú de tres puntos** (editar, duplicar, eliminar) | Recompensas, clientes y empleados |
| **Interruptor de estado al instante** | Recompensas y usuarios de empleados |
| **Requisitos de contraseña con tilde en vivo** (`PasswordChecklist`) | Registro, perfil y usuarios de empleados |
| **Fecha de nacimiento en tres campos** (`SplitDateInput`) | Registro, alta en caja y perfil |
| **Validación mientras se escribe** y aviso de lo que falta arriba del botón (`SubmitHint`) | Todos los formularios |
| **Estados vacíos** con título, motivo y acción (`EmptyState`), con tono propio en el Cliente | Listados |
| **Cierre con Escape** en los modales que faltaban | Todos |
| Tipografía DM Sans (Playfair solo en títulos), foco de 2 px, botones con animación y tamaños 32×18 px, tablas separadas por contraste | Toda la app |
| **Responsive** de toda la app y diseño sobrio en Estadísticas y Configuración de puntos (`14bc136`) | Toda la app |
| Ayuda **?** con tooltip (`InfoHint`) | Formularios |
| **Listados de 6 filas fijas** (`9316285`) | Recompensas, Canjes, Clientes, Consumos, Auditoría, historial de Notificaciones y movimientos de la ficha |

> ⚠️ El último punto **reemplaza** la regla del contrato S5-57 ("las filas que entran en la pantalla"). El
> paginado es de 6 filas fijas, también en Misiones desde el 03/12. Falta llevarlo al contrato.

### 3.7 Backend: cosas que no estaban en el contrato

| Qué | Commit |
|---|---|
| **Seed de datos de demo** (`npm run seed:demo`) para la presentación de regularidad: replica las reglas de puntos y consumos con fechas pasadas, en una sola transacción | `3cbe7ca` |
| Corrección de **teléfono de empleado faltante guardado como `NULL`** y habilitación del e2e de re-registro | `7b387b0` |
| Limpieza: se sacó el evento `document-changed` sin uso y las notas de implementación del Sprint 4 | `b8a4ab6` |

---

## 4. Lo que falta

| Qué | Capa | Nota |
|---|---|---|
| Avisos de `npm audit` en el backend (26, sin críticos) | Backend | De `jest`, `prisma` y `@nestjs/mau` |
| `PointsMovementsService.listAll` sin uso en producción | Backend | `faltante-sprint-4.md` |
| Despliegue (Vercel, Render, base) y variables de producción | Despliegue | `notificaciones-puesta-en-produccion.md` |
| Dominio propio en Resend | Externo | Sin dominio, los correos solo llegan a la cuenta de Resend |
| Pasar `develop` a `main` y poner el tag | Git | `main` está en `83517ff` (12/11) |
| Tablas de asignaciones de las historias y documentos del producto fuera del repo | Documentos | Los actualiza el equipo |

---

## 5. Diferencias entre el contrato y el código

| # | Tema | Contrato | Código |
|---|---|---|---|
| 1 | Promos del Cliente | S5-36: sin tarjeta ni catálogo de promociones para el Cliente | Carrusel y detalle con promos fijas |
| 2 | Paginado | S5-57: las filas que entran en la pantalla | 6 filas fijas |
| 3 | Notificaciones del Cliente | Sin pantalla del Cliente | Pantalla informativa en Mi perfil |
| 4 | Reenvío que falló | §3.8.5 no da el mensaje | Mensaje propio, a confirmar (`notificaciones-puesta-en-produccion.md`, P-5) |

Las decisiones tomadas al programar están en `docs/seguimiento/decisiones-de-implementacion.md`.
