# Monitorización

Dos formas **complementarias** de vigilar Villa de Ciria:

| | Vigila | Dirección | Quién avisa |
| --- | --- | --- | --- |
| **UptimeRobot** (externo) | que la web **responda** | de fuera → dentro | correo |
| **healthchecks.io** (dead man's switch) | que el **servidor siga vivo** | de dentro → fuera | correo |
| **Avisos propios por Telegram** | servicios internos (media, chat, n8n, OpenWA) | interno | Telegram |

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
5. En la check → **Integrations** → añade **Email** (tu correo).

### Probar que funciona

- Espera 2–3 min y en healthchecks la check debe pasar a **«up»** (verde).
- Para probar el aviso: para el timer (`sudo systemctl stop villadeciria-notify.timer`)
  y, tras ~10 min sin ping, debe llegarte el correo. Luego vuelve a arrancarlo
  (`sudo systemctl start villadeciria-notify.timer`).

---

## 4. Avisos propios por Telegram (ya activos)

`notify-events.mjs` comprueba cada 2 min **media, chat, n8n y OpenWA** y avisa por
Telegram cuando alguno **cae o se recupera**, y cuando **falla una publicación
programada** o la **auto-publicación diaria**.

Requiere `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` en `media-service/.env`
(ver [`docs/BOT_TELEGRAM.md`](BOT_TELEGRAM.md)).

Estado interno a mano: panel `/admin/estado` o bot `/estado`.

---

## Variables (`media-service/.env`)

| Variable | Para qué |
| --- | --- |
| `HEALTHCHECK_URL` | Ping URL de healthchecks.io (vacío = desactivado). |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | Avisos propios por Telegram. |

---

## 5. Errores en el navegador

- `src/lib/logger.js` guarda los errores en `window.__appErrors` y los muestra
  en consola con el prefijo `[app-error]` (útil para soporte y pruebas E2E).
- `src/lib/chunkRecovery.js` y `public/chunk-recovery.js` detectan fallos al
  cargar un chunk de una versión anterior. La web se recarga una vez con un
  parámetro anticaché y, si el fallo persiste, `ErrorBoundary` muestra un aviso
  con botón **Recargar** en lugar de una pantalla en blanco.
