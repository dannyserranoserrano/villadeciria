# Arquitectura

## Visión general

```
                 ┌──────────────────────── Apache (HTTPS, CSP) ────────────────────────┐
 Navegador ─────▶│  villadeciria.com  →  SPA (dist/ en /var/www/villadeciria-web)        │
 (React SPA)     │  /api/media   →  127.0.0.1:8100  (media-service: R2 + correo)          │
                 │  /api/chat    →  127.0.0.1:8099  (chat_api.py: RAG Python)             │
                 │  /api/chat-n8n→  127.0.0.1:5678  (n8n webhook)                          │
                 │  /matomo, /Libreria (proxies)                                          │
                 └───────────────┬──────────────────────────┬────────────────────────────┘
                                 │                          │
                     Supabase (Auth + Postgres + RLS)   Cloudflare R2 (imágenes)
                                 ▲                          ▲
                                 │                          │
                        (cliente supabase-js)      media-service (sharp → WebP)
                                 ▲
                                 │  HTTP (127.0.0.1:2785)
                        OpenWA (Docker) ──▶ WhatsApp (grupo del pueblo)
```

- **WhatsApp**: gateway **OpenWA** autoalojado (Docker, `127.0.0.1:2785`,
  `deploy/openwa/`). El `media-service` le envía los avisos al grupo y recibe
  sus mensajes por **webhook** (firmado con HMAC) → tabla `whatsapp_messages`.
  La **sesión se vigila** cada 2 min; si deja de estar `READY`, el bot de
  incidencias avisa y recuerda cada 12 h hasta la revinculación.

- **SPA** estática servida por Apache. Habla **directamente con Supabase**
  (Auth + datos con RLS) y con R2 (imágenes públicas).
- **media-service** (Node/Express, localhost:8100) hace lo que requiere secreto
  de servidor: subir a **R2** (con conversión **WebP**), **enviar correo**
  (nodemailer/Gmail), los **avisos** y la integración de **WhatsApp** (OpenWA).
- **Telegram**: dos bots: operaciones (`telegram-bot.mjs`,
  `villadeciria-telegram`) e incidencias (`alerts.mjs` + `wa-session-alert.mjs`,
  vía `notify-events.mjs`).
- **Asistente IA**: RAG con **Ollama** (embeddings `nomic-embed-text`) +
  **Qdrant** (colección `villadeciria`) + LLM. Dos caminos: **Python**
  (`/api/chat`, principal) y **n8n** (`/api/chat-n8n`, respaldo).

## Frontend

- **Vite 8** + React 19 + React Router 7 (SPA con `FallbackResource /index.html`).
- Tailwind 3 (tema Villa de Ciria) + CSS propio (`villa.css`).
- Estado de sesión con Supabase JS (`authContext`). Rutas protegidas con
  `ProtectedRoute` (sesión y rol admin).
- Estructura por "apps": `apps/web` (web pública) y `apps/kedamos` (app),
  con `components/layout` compartido.
- **Galería (`/galeria`)** y **Mapa (`/mapa`)** son páginas propias; la portada
  enlaza a ellas. El visor de la galería limita las flechas a la subcategoría
  abierta, con zoom (+/−, rueda, doble clic, pellizco), arrastre, teclado y
  Escape. `ImageLightbox` se reutiliza en **Gestión de Archivos** en modo
  `review` (sin Reportar/Compartir/Me gusta).
- **Lectura en voz alta**: `lib/speech.js` + `components/site/SpeechButton`
  centralizan el control (escuchar/pausar/continuar) y limpian Markdown.
- **Recuperación de despliegues**: `lib/chunkRecovery.js`,
  `public/chunk-recovery.js` y `components/ErrorBoundary` recargan una vez si
  falta un chunk antiguo y evitan la pantalla en blanco.

## Servicios

### media-service (`media-service/`)
- `server.js` (Express): punto de entrada — CORS, JSON (guarda `rawBody` para la
  firma HMAC), montaje de los routers, `GET /health` y manejo de errores.
- `core.mjs`: núcleo compartido — entorno, cliente S3 (R2), JWKS/JWT de Supabase,
  correo (`nodemailer`), cliente REST `sb()`, `verifyUser`/`requireAuth`/
  `requireAdmin`/`requireOwner`, `rateLimit`, `upload` (multer), conversión a
  **WebP** (`toWebp`/`storeImage`), `escapeHtml` y `verifyTurnstile`.
- `routes/`:
  - `media.mjs`: `POST /upload`, `POST /upload-event`, subidas firmadas
    (`/sign-upload*`, `/register-*`), `GET /image/*` (sirve R2 por el dominio),
    `GET /list`, `DELETE /object`, `POST /delete-event-image`. Moderación IA.
    Si falla la API S3, `/image/*` usa `R2_PUBLIC_DEV_URL` (bucket público
    `r2.dev`) como respaldo para servir imágenes y vídeos.
  - `notify.mjs`: `POST /notify`, `POST /notify-test`, `POST /suggest` (buzón).
  - `chat.mjs`: `POST /chat-n8n` (respaldo del asistente; exige sesión o captcha).
  - `account.mjs`: cuenta propia (`/delete-account`, `/password-changed`) y
    gestión de usuarios del propietario (`/admin-user*`).
  - `system.mjs`: `GET /system-status`, `POST /telegram-test`,
    `POST /alert-test` y carteles de portada (`GET/POST /poster`,
    `POST /poster-delete`).
  - `ingest.mjs`: `POST /reindex-knowledge` y `/status`.
  - `og.mjs`: `GET /og/evento/:id` (Open Graph para bots/redes).
  - `ocr.mjs`: `POST /ocr-poster` (OCR de carteles con IA de visión).
  - `whatsapp.mjs`: webhook (`POST /wa-webhook`, firma HMAC `X-OpenWA-Signature`),
    bandeja de fotos/vídeos (`GET /wa-media`, `/wa-media-approve|reject|delete|
    youtube`) y mensajes (`GET /wa-status|groups|messages`, `POST /wa-send|
    send-file|forward|message-delete|messages-clear|compose|setup`).
  - `social.mjs`: `POST /social-caption`, calendario de redes (`/social-posts*`),
    informe (`/social-report*`) y automatizaciones (`/automations*`).
- Auth por **JWT de Supabase** (JWKS) + comprobación de rol.
- `notify-events.mjs`: avisos automáticos (eventos, actividades, galerías,
  recordatorios) según preferencias, y publicación en el **grupo de WhatsApp**
  si `WHATSAPP_NOTIFY_GROUP=true`; resumen diario de lotería, confirmaciones
  (`email_queue`), avisos al comprador, borrado de pasados, saludo diario con el
  tiempo (en `actions.mjs`) y **vigilancia HTTP/systemd y de la sesión de OpenWA**
  por el bot de incidencias. Lo ejecuta un **systemd timer** cada 2 min.
- `whatsapp.js`: cliente del gateway **OpenWA** (envío de texto, imagen,
  vídeo, audio y documentos; estados y listado de grupos).
- `archive/import-old-photos.mjs`: importación masiva (fotos antiguas) a R2 +
  galería (script puntual ya ejecutado; se conserva archivado).

### Asistente IA
- `chat_api.py` (Python, `127.0.0.1:8099` vía `CHAT_HOST`, systemd `chat-api`):
  embebe la pregunta, busca en Qdrant (umbral de similitud), construye contexto
  y llama al LLM configurado con `LLM_API_URL`/`LLM_API_KEY`/`LLM_MODEL`
  (por defecto Google AI Studio, `gemini-flash-lite-latest`). Reintento +
  post-proceso (texto plano). Rate limit 20/60s.
- `ingest_knowledge.py`: ingesta a Qdrant desde **Supabase** (contenido vivo) +
  servicios + fuentes externas (solo texto limpio; descarta PDF/binarios).
- `n8n`: workflow "Chat Villa de Ciria" (webhook `/webhook/villa-chat`).

## Datos

- **Supabase** (PostgreSQL): contenido del sitio (`site_*`), app
  (`profiles/activities/events/reserves/event_images`), comunidad, avisos,
  reportes y **mensajes del grupo de WhatsApp** (`whatsapp_messages`). **RLS en
  todas las tablas**.
- **Cloudflare R2**: bucket `villadeciria-web` (almacenamiento). Las imágenes se
  sirven **desde el propio dominio** (`https://villadeciria.com/media-img/…`),
  con Apache proxy al `media-service` (`/image`) que lee de R2 por su API S3;
  así no se depende de `r2.dev` (que algunas redes bloquean). Imágenes subidas
  en **WebP** (reescaladas a máx. 1920 px) para reducir peso. Las **fotos de
  eventos** se suben **directamente a R2** desde el navegador (URL firmada); el
  servidor solo las convierte y registra, para no depender de la red de casa.
- **YouTube**: galería de vídeos (embeds).

## Despliegue

- Apache sirve la SPA y hace de proxy a los servicios locales. Los assets con
  hash se sirven con caché `immutable`; `index.html` y `sw.js` se revalidan. En
  el vhost, `/assets` no usa `FallbackResource` (un chunk antiguo devuelve 404).
- `systemd`: `villadeciria-media` (media-service), `villadeciria-notify.timer`
  (avisos), `villadeciria-telegram` (bot de comandos), `villadeciria-reindex.timer`
  (diario 04:30), `chat-api` (Python).
- **Docker**: contenedor `openwa` (gateway de WhatsApp, `deploy/openwa/`).
- Scripts en `deploy/` (ver [DESPLIEGUE.md](DESPLIEGUE.md)).
