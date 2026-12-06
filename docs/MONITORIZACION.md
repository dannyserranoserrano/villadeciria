# Monitorización

Tres formas **complementarias** de vigilar Villa de Ciria:

| | Vigila | Dirección | Quién avisa |
| --- | --- | --- | --- |
| **UptimeRobot** (externo) | que la web **responda** | de fuera → dentro | correo |
| **healthchecks.io** (dead man's switch) | que el **servidor siga vivo** | de dentro → fuera | correo |
| **Bot de incidencias (Telegram)** | web, servicios, publicaciones y sesión de WhatsApp | interno | Telegram (**@VillaDeCiriaOpsBot**, exclusivo) |

Con las tres cubres: web caída, servidor caído y servicio interno caído.

---

## 1. Endpoint de salud (ya disponible)

`https://villadeciria.com/api/media/health` → responde `{"ok":true,"bucket":"villadeciria-web"}`.

Comprobar a mano:

```bash
curl -s https://villadeciria.com/api/media/health
```

---

## 2. UptimeRobot (¿responde la web?)

> **Estado actual**: monitor **activo**; se han verificado pings `HEAD` cada
> 5 min desde varias IPs de UptimeRobot con respuesta 200. healthchecks.io y el
> bot de incidencias también están listos.

1. Crea una cuenta gratis en <https://uptimerobot.com>.
2. **+ Add New Monitor**:
   - **Monitor Type**: `HTTP(s)`
   - **Friendly Name**: `Villadeciria`
   - **URL**: `https://villadeciria.com/api/media/health`
   - **Monitoring Interval**: `5 minutes`
   - **Alert Contacts**: marca tu correo.
3. Guarda. Si la URL deja de responder `200`, te avisa por correo.

> Alternativas equivalentes: BetterStack, Uptime Kuma (autoalojado), etc.

---

## 3. healthchecks.io (dead man's switch)

> **Estado actual**: `HEALTHCHECK_URL` ya está configurado en
> `media-service/.env`, el timer hace ping cada 2 min y la check tiene asignado
> su canal de **Email** (ver paso 5). Los pasos 1-4 son la guía por si hay que
> recrear la check.

Al revés que UptimeRobot: **tu servidor hace ping** a healthchecks cada 2 min
(lo hace `notify-events.mjs`). Si deja de hacerlo (servidor caído, timer parado),
healthchecks te avisa.

1. Crea una cuenta gratis en <https://healthchecks.io>.
2. **Add Check**:
   - **Name**: `Villadeciria notify`
   - **Period**: `5 minutes`
   - **Grace**: `5 minutes`
3. Copia la **Ping URL** (tipo `https://hc-ping.com/xxxxxxxx-...`).
4. Pégala en `media-service/.env`:
   ```
   HEALTHCHECK_URL=https://hc-ping.com/xxxxxxxx-...
   ```
   No hace falta reiniciar nada: el timer la cogerá en la siguiente pasada
   (cada 2 min).
5. **Email**: el canal de la cuenta ya está **asignado** a la check. Si hay que
   cambiarlo, créalo en *Project Settings → Integrations* y ejecuta
   `node --env-file=media-service/.env media-service/link-healthchecks-email.mjs`
   (o pasa el nombre del canal como argumento). La API solo lista/asigna
   canales; no los crea.
5. En la check → **Integrations** → añade **Email** (tu correo).

### Probar que funciona

- Espera 2–3 min y en healthchecks la check debe pasar a **«up»** (verde).
- Para probar el aviso: para el timer (`sudo systemctl stop villadeciria-notify.timer`)
  y, tras ~10 min sin ping, debe llegarte el correo. Luego vuelve a arrancarlo
  (`sudo systemctl start villadeciria-notify.timer`).

---

## 4. Bot de incidencias (Telegram)

`notify-events.mjs` comprueba cada 2 min y avisa por el **bot exclusivo @VillaDeCiriaOpsBot** (`media-service/alerts.mjs`,
 distinto del bot de comandos @VillaDeCiriaBot) de **todos** estos fallos:

- **Página web** y servicios internos: media, chat, n8n y OpenWA (HTTP).
- **Servicios systemd** caídos: media, telegram, chat-api y Apache.
- **Sesión de WhatsApp (OpenWA)**: si deja de estar `READY`, avisa enseguida con
  las instrucciones para volver a vincular el número, lo recuerda cada
  `WA_ALERT_REMINDER_HOURS` horas (12 por defecto) y avisa cuando se recupera.
  Sin esta revisión los envíos y la recepción por WhatsApp se paran en silencio.
- **Publicaciones** fallidas (programadas y auto-publicación diaria).
- **Correos de confirmación** encolados que no se pueden enviar.
- **Copias de seguridad** de la base de datos fallidas.

La lógica está en `notify-events.mjs` (`HEALTH_CHECKS`, `HEALTH_UNITS`,
`checkWhatsappSession()`) y `wa-session-alert.mjs`. Además de `READY`, se vigila
que lleguen webhooks: si no hay mensajes en `WA_WEBHOOK_STALE_HOURS` durante el
día, avisa de posible desvinculación (el estado `ready` de OpenWA no basta).

El bot de operaciones (`@VillaDeCiriaBot`) sigue sirviendo solo para comandos;
los avisos van por **@VillaDeCiriaOpsBot**, configurado en
`ALERT_TELEGRAM_BOT_TOKEN`. Como `ALERT_TELEGRAM_CHAT_ID` está vacío, los avisos
se entregan en el chat del propietario (`TELEGRAM_CHAT_ID`) **usando el token
del bot de incidencias**. El fallback al bot de operaciones solo existe en código
para el caso de que falte el token; hoy no está activo.

Estado y prueba: **Panel → Estado del sistema** (`/admin/estado`), botón
«Enviar prueba» del **bot de incidencias** (`POST /api/media/alert-test`,
`alertTest()` en `src/lib/media.js`; la del bot de operaciones es
`telegramTest()`).

---

## Variables (`media-service/.env`)

| Variable | Para qué |
| --- | --- |
| `HEALTHCHECK_URL` | Ping URL de healthchecks.io (**ya configurado**; vacío = desactivado). |
| `HEALTHCHECKS_API_KEY` | Clave de API de proyecto (read-write) **configurada**; con ella se asignó el canal de email a la check. |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | Bot de operaciones y chat del propietario. |
| `ALERT_TELEGRAM_BOT_TOKEN` | Token de **@VillaDeCiriaOpsBot** (**configurado**; si estuviera vacío, el código caería al bot de operaciones como fallback). |
| `ALERT_TELEGRAM_CHAT_ID` | Chat que recibe los avisos (vacío = usa `TELEGRAM_CHAT_ID`; el bot sigue siendo el de incidencias). |
| `WA_ALERT_REMINDER_HOURS` | Horas entre recordatorios mientras OpenWA esté desconectado (**12**; aviso al perder `READY`, recordatorios y aviso de recuperación). |
| `WA_WEBHOOK_STALE_HOURS` | Horas sin recibir mensajes (de 08 a 23 h) para avisar aunque el estado diga `READY` (**4**); detecta desvinculaciones silenciosas. |

---

## 5. Errores en el navegador

- `src/lib/logger.js` guarda los errores en `window.__appErrors` y los muestra
  en consola con el prefijo `[app-error]` (útil para soporte y pruebas E2E).
- `src/lib/chunkRecovery.js` y `public/chunk-recovery.js` detectan fallos al
  cargar un chunk de una versión anterior. La web se recarga una vez con un
  parámetro anticaché y, si el fallo persiste, `ErrorBoundary` muestra un aviso
  con botón **Recargar** en lugar de una pantalla en blanco.
