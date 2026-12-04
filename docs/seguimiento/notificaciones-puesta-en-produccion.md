# Notificaciones: lo que falta para ponerlas en producción

> **Para qué sirve este archivo.** El código de las notificaciones (US-14, 15, 47, 48, 49 y 50) y de la foto de la recompensa (US-34)
> está terminado y probado. Para que **funcione en producción** faltan cosas que **no son de código**: configurar el servidor,
> conseguir un dominio y confirmar decisiones con otras personas. Está escrito para que cada una pueda hacerla sin haber
> estado en la conversación. Fecha: 02/12/2026.
>
> **Qué se probó con cuentas reales (02/12):** Cloudinary (20 de 20 comprobaciones) y Resend (el correo llega y se ve bien en Gmail),
> este último con el remitente de prueba `onboarding@resend.dev`. Detalle en `faltante-base-5.md`, ítem B-1.

> **Antes de P-1 y P-2: confirmar que el backend esté desplegado.** Los documentos del repo (`estado-actual.md`, "Despliegue en Vercel,
> Render y Neon", y `deuda-tecnica.md`) dicen que el despliegue **todavía no estaba creado**: no hay `vercel.json` ni configuración de
> despliegue en el repo. Si el backend aún no está publicado en Render, **no hay nada a qué cargarle variables**: P-1 y P-2 se hacen al crear
> el servicio (en Render, **New → Web Service**, el formulario trae la sección **Environment Variables**), junto con las del resto del backend
> (`DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, etc.; ver `backend/.env.example`). Quien sepa si existe el servicio debe aclararlo acá.

## Para cada integrante (en su computadora)

El archivo `backend/.env` de cada persona **no se sube a GitHub**: las claves no se comparten por el repo. Cada integrante elige:

**Opción 1 (la normal, no hace falta pedirle nada a nadie):** dejar en `backend/.env`
```
IMAGES_STORAGE_ENABLED=false
NOTIFICATIONS_EMAIL_ENABLED=false
```
Todo funciona igual, pero con adaptadores de mentira: no se mandan correos reales ni se suben fotos reales (el correo queda en el log y se
registra como "No enviada"; la foto se valida pero no se sube). Es lo que usan los tests.

**Opción 2 (para probar fotos o correos de verdad):**
- **Fotos (Cloudinary):** quien tiene la cuenta le pasa las tres claves **por un canal privado** (nunca GitHub ni un chat grupal) y la persona
  completa `IMAGES_STORAGE_ENABLED=true`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`. Todos suben a la misma
  carpeta de la misma nube.
- **Correos (Resend):** mientras el remitente sea `onboarding@resend.dev` (no hay dominio propio, ver P-3), **todos los correos llegan solo al
  email de la cuenta de Resend**, sin importar quién los dispare. Compartir la clave no cambia eso. Para que cada integrante reciba los suyos
  hace falta el dominio propio verificado.
- Al terminar de probar, volver las dos variables a `false`.

---

## Resumen

| # | Qué hay que hacer | Quién | Bloquea | Estado |
|---|---|---|---|---|
| P-1 | Cargar las variables de Resend y Cloudinary en el servidor | Quien administre Render | Que salgan correos y fotos en producción | ⬜ Sin hacer |
| P-2 | Mantener el servidor despierto (avisos de las 09:00 y promociones programadas) | Quien administre Render, con el equipo | Que salgan los avisos automáticos | ⬜ Sin decidir |
| P-3 | Conseguir y verificar un dominio propio en Resend | La Vitto o el equipo | Escribirles a clientes reales | ⬜ Sin hacer |
| P-4 | Confirmar las 7 decisiones de US-14 | Deni, o quien lleve el contrato | Nada (ya están implementadas) | ⬜ Por confirmar |
| P-5 | Llevar al contrato el mensaje del reenvío que falla otra vez | Quien lleve el contrato | Nada | ⬜ Sin hacer |
| P-6 | Agregar `photoUrl` a las respuestas de canjes | — | Que el canje muestre la foto | ✅ Hecho (03/12) |
| P-7 | Arreglar dos e2e que fallan por el orden del listado de recompensas | — | Nada del código (solo los tests) | ✅ Hecho (03/12) |
| P-8 | Decidir si el botón "Reenviar" se oculta en los reenvíos que fallaron | Quien tenga el frontend de US-14 | Nada | ⬜ Sin decidir |
| P-9 | Recorrido manual con el frontend y el backend reales juntos | El equipo | Nada | 🟨 Hecho el 03/12 con fotos y correos simulados; falta con las cuentas reales |
| P-10 | Ver el correo en Outlook | Opcional, después de P-3 | Nada | ⬜ Opcional |

---

## P-1. Cargar las variables en el servidor

### Qué es
El archivo `backend/.env` de cada computadora **no se sube a GitHub** (a propósito, para que las claves no se filtren). El servidor de
producción tiene su propia configuración, que se completa en el panel de Render. Sin ella, en producción **no salen correos ni se
guardan fotos**: el sistema usa los adaptadores de mentira.

### Qué hacer (paso a paso, en Render)
1. Entrar a `render.com` con la cuenta del proyecto y abrir el servicio del backend.
2. En el menú del servicio, abrir **Environment**.
3. Con **Add Environment Variable**, agregar una por una (nombre y valor):

| Nombre | Valor |
|---|---|
| `NOTIFICATIONS_EMAIL_ENABLED` | `true` (**solo cuando P-3 esté hecho**; mientras tanto `false`, ver P-3) |
| `RESEND_API_KEY` | La clave de Resend (empieza con `re_`) |
| `NOTIFICATIONS_FROM` | `Vitto Club <avisos@el-dominio-verificado.com>` |
| `IMAGES_STORAGE_ENABLED` | `true` |
| `CLOUDINARY_CLOUD_NAME` | El nombre de la nube de Cloudinary |
| `CLOUDINARY_API_KEY` | La clave de Cloudinary |
| `CLOUDINARY_API_SECRET` | El secreto de Cloudinary |

4. Guardar (**Save Changes**). Render reinicia el servidor solo.
5. Comprobar en los logs del servicio que arranca sin errores. Si falta una variable con el envío prendido, el servidor **no arranca** y el
   mensaje dice cuál falta.

### Reglas
- **Nunca** pegar las claves en un chat, en un issue ni en un archivo del repo. Si una se expone, regenerarla en el panel del servicio.
- Las variables `NOTIFICATIONS_CRON_ENABLED` y `PROMOTIONS_CRON_ENABLED` vienen prendidas por defecto: **no hay que tocarlas**.
- Cada persona que corre el backend en su computadora usa su propio `.env`, con las dos variables de pruebas en `false`.

---

## P-2. Mantener el servidor despierto

### Qué es
Los avisos de **cumpleaños** y de **puntos por vencer** los manda un proceso automático **del propio backend**, todos los días a las
**09:00** (hora de Argentina). Las **promociones programadas** se revisan **cada minuto**. Hay además otros procesos del sistema (vencimiento
de puntos a las 00:05, fin de mes de misiones a las 00:10). Todos corren dentro del servidor, así que **tiene que estar prendido** cuando les toca.

### El problema
En el plan gratis de Render, el servidor se **apaga solo** si pasan unos 15 minutos sin visitas. Si está apagado:
- A las 09:00 **no sale ningún aviso** de ese día, y **no se recupera solo** al prenderse (no corre al iniciar, a propósito).
- Las promociones programadas no salen en su minuto.

### Opciones (el equipo elige una)
| Opción | Cómo | A favor | En contra |
|---|---|---|---|
| **A. Plan pago de Render** (unos 7 USD al mes) | En el panel del servicio, cambiar el plan | Nunca se apaga. Lo más confiable | Cuesta dinero |
| **B. Plan gratis + visita cada 10 minutos** | Un servicio gratuito abre la dirección de salud del backend cada 10 minutos y lo mantiene despierto | Gratis. Alcanza para la demo | Es un parche; depende de ese servicio externo |

### Cómo hacer la opción B
1. Crear una cuenta gratis en `cron-job.org` (o UptimeRobot).
2. Crear una tarea nueva (**Create cronjob**) con la dirección `https://<la-app>.onrender.com/api/health`, método `GET`.
3. Programarla **cada 10 minutos**, todos los días, y guardar.
4. Comprobar en el historial de la tarea que responde `200`.

### Si un día se perdió el aviso
Se puede correr a mano desde el backend: `npm run notifications:send`. Es seguro repetirlo: no repite lo que ya salió. El regalo de
cumpleaños de un día en que el servidor estuvo apagado **no se hace solo al día siguiente**.

---

## P-3. Dominio propio en Resend

### Qué es
Hoy los correos salen de `onboarding@resend.dev`, una dirección de prueba de Resend que **solo entrega al email de la cuenta de Resend**.
Para escribirles a los clientes, el correo tiene que salir de un **dominio propio verificado** (por ejemplo `avisos@lavitto.com.ar`).
Un Gmail **no sirve**: Resend lo rechaza con "The gmail.com domain is not verified". La Vitto **no tiene dominio propio** hoy.

### Qué hacer
1. **Conseguir un dominio**, a nombre de La Vitto (no de una persona del equipo), para que lo controlen al terminar el proyecto. Un `.com`
   cuesta unos 10 a 15 USD al año; un `.com.ar` se registra en `nic.ar` (consultar el precio actual).
2. En Resend → **Domains → Add Domain**, escribir el dominio.
3. Resend muestra unos registros DNS (SPF y DKIM). Copiarlos en el panel de DNS de donde se compró el dominio.
4. Esperar (de minutos a unas horas) hasta que Resend muestre **Verified**.
5. Cambiar `NOTIFICATIONS_FROM` (en Render, P-1) a `Vitto Club <avisos@el-dominio.com>`.
6. Mandar un correo de prueba y comprobar que llega a una dirección que no sea la de la cuenta de Resend.

### Importante
- **Mientras no haya dominio, `NOTIFICATIONS_EMAIL_ENABLED` tiene que estar en `false` en producción.** Con `true`, todos los correos a
  clientes quedarían `FAILED`, y un correo fallido **se puede reenviar una sola vez**: si también falla ese reenvío, ya no se puede reintentar.
  Con `false` los avisos se registran como "No enviada" y el resto del sistema anda igual.
- **Para la demo o la entrega** alcanza con `onboarding@resend.dev` y un cliente de prueba con el email de la cuenta de Resend. Una promoción
  "a todos los clientes activos" deja `FAILED` a los que tengan otro email: enviarla a un nivel donde solo esté el cliente de prueba.
- **Límite del plan gratis de Resend:** 100 correos por día y 3.000 por mes. Una promoción a más clientes que eso deja los que pasan el tope
  como `FAILED`, que se pueden reenviar a mano al día siguiente. Para uso real conviene un plan pago (confirmar el precio en `resend.com/pricing`).
- Si un cliente **responde** un correo, la respuesta llega a esa dirección: conviene que sea una casilla que alguien revise.

---

## P-4 a P-10 (resumen de cada una)

**P-4. Decisiones de US-14.** Las 7 están en `notificaciones-pendientes.md`, sección N-3. Están implementadas y cada una cambia en un solo
lugar. Hay que confirmarlas o corregirlas. Ya aprobó Montse la 1 (con el mensaje nuevo), 2, 3, 5 y 6; la 4 (errores del `PUT` en `details`) la
revisa Montse más adelante.

**P-5. Mensaje nuevo en el contrato.** Cuando un reenvío falla otra vez y se intenta reenviar de nuevo, el backend responde
`409 NOTIFICATION_NOT_RESENDABLE` con "Este correo es un reenvío que falló y no se puede volver a reenviar.". El contrato (§3.8.5) dice solo
"no se puede volver a reenviar" y no da el texto. Fue una **decisión tomada a pedido de Montse (02/12)**: hay que llevarla al contrato.

**P-6. `photoUrl` en los canjes.** El contrato (S5 §3.5.2) dice que `photoUrl` viaja en las respuestas de canjes, pero `redemptions` no la
expone en ninguna respuesta propia: solo la trae el catálogo del Cliente. Es de la historia de canjes y no de US-34. Hay que decidir quién la hace.
**Hecho el 03/12:** las respuestas de canjes traen `reward.photoUrl` (la foto actual de la recompensa).

**P-7. Dos e2e que fallan.** `test/rewards-edit.e2e-spec.ts` y `test/rewards-create.e2e-spec.ts` asumen que el listado de recompensas va ordenado
por última modificación. El commit `3974ca2` (S5-45) lo cambió a **orden por fecha de alta** (`order=RECENT`) y esos tests no se actualizaron.
Es solo de los tests: el código funciona según el contrato. Hay que actualizar los casos de orden.
**Hecho el 03/12.**

**P-8. Botón "Reenviar" en el historial.** Hoy el frontend lo muestra en toda fila `FAILED` sin `resent`, incluidos los reenvíos que fallaron
(`resentFromId` distinto de null). Si se hace clic, el backend responde el `409` de P-5 y el frontend muestra el mensaje bien. El contrato dice
"solo en las que fallaron y todavía no se reenviaron": hay que decidir si un reenvío fallido cuenta o se oculta el botón. Archivo:
`frontend/src/features/notifications/components/HistoryTab.tsx`.

**P-9. Recorrido manual con el backend real.** El frontend se hizo contra MSW y no se probó junto con este backend. Antes de la entrega,
recorrer: Configuración → Notificaciones (mensajes, historial y reenvío), promociones (enviar ahora, programar y cancelar) y la foto de la
recompensa (subir, reemplazar y quitar).

**P-10. Outlook.** Cada programa de correo dibuja el HTML un poco distinto. En Gmail se ve bien. Ver el correo en Outlook solo se puede
probar con un dominio verificado (P-3). Es opcional.
