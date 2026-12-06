# Despliegue

Producción en **Apache** (`villadeciria.com`), servidor propio detrás de NAT
(solo se reenvían 80/443).

## Estructura en el servidor

| Elemento | Ruta |
|---|---|
| Web (build) | `/var/www/villadeciria-web` |
| vhost principal | `/etc/apache2/sites-available/villadeciria.com.conf` |
| redirección kedamos | `/etc/apache2/sites-available/kedamos*.conf` |
| media-service | `…/VilladeciriaWeb/media-service` (systemd `villadeciria-media`) |
| timer de avisos | systemd `villadeciria-notify.timer` |
| bot de operaciones | systemd `villadeciria-telegram` (`telegram-bot.mjs`) |
| reindexado diario | systemd `villadeciria-reindex.timer` (04:30) |
| asistente IA | `chat_api.py` (systemd `chat-api`) + n8n (docker) + Qdrant + Ollama |

## DNS

- `*.villadeciria.com` (wildcard) → servidor. `kedamos.` y `n8n.` incluidos.
- `villadeciria.com` y `www.` → servidor.

## Scripts (`deploy/`)

| Script | Hace |
|---|---|
| `publish.sh` | Compila y copia `dist/` a producción (rápido, para iterar) |
| `prod.sh` | Build + media-service + **timer de avisos** + vhosts + reload **y despliega también el entorno de test** (`deploy.sh`) |
| `deploy.sh` | Despliegue del entorno de **test** (`test.villadeciria.com`) |
| `publish-root.sh` | Wrapper root-owned para publicar la web desde el bot (`/usr/local/sbin/villadeciria-publish`) |
| `villadeciria.com.conf` | vhost (SPA + proxies + CSP) |
| `kedamos-redirect*.conf` | redirección a `/eventos` |
| `villadeciria-media.service` | systemd del media-service |
| `villadeciria-notify.service` / `.timer` | avisos automáticos |
| IA (`publish-ai.sh`) | Instala/reinicia el asistente (`chat-api`, corre desde `assistant/`) |

### Desplegar

```bash
cd /home/chronosdrift01/Documents/github/VilladeciriaWeb
./deploy/publish.sh     # solo web
./deploy/prod.sh        # todo (web + vhost + servicios + timer)
```

> `prod.sh` **no** instala dependencias de `media-service`. Si cambian
> (p. ej. se añadió `web-push`), ejecuta antes
> `npm install --prefix media-service`.

### Despliegue desde Telegram

El bot puede publicar la web con `/deploy`. Usa un wrapper root-owned que
compila como el usuario del repo y copia `dist/` a `/var/www`; no ejecuta scripts
del repositorio como root. Instalación (una vez):

```bash
sudo install -m 0755 -o root -g root deploy/publish-root.sh /usr/local/sbin/villadeciria-publish
sudo install -m 0440 deploy/sudoers-villadeciria-deploy /etc/sudoers.d/villadeciria-deploy
sudo visudo -c
```

El despliegue completo (`./deploy/prod.sh`, con Apache/systemd) es manual; `/prod`
solo devuelve las instrucciones. Ver [`BOT_TELEGRAM.md`](BOT_TELEGRAM.md).

## Base de datos (migraciones)

El esquema se versiona en `supabase/migrations/` (registro en
`public.schema_migrations`). Aplicar con el runner (`psql`):

```bash
export DATABASE_URL='postgresql://postgres.<ref>@aws-0-eu-west-2.pooler.supabase.com:5432/postgres?sslmode=require'
export PGPASSWORD='<DB_PASSWORD>'
npm run migrate:status
npm run migrate
```

Detalles en [BASE_DE_DATOS.md](BASE_DE_DATOS.md).

## Copias de seguridad (y restauración)

Copia semanal automática de la BD a **R2** (`media-service/backup-db.mjs`,
automatización `db_backup`): volcado `pg_dump -Fc` en `backups/AAAA-MM-DD.dump`
(se conservan las 8 últimas). También se puede lanzar a mano con el bot
(`/backup`).

**Probar/restaurar en un Postgres desechable** (sin tocar producción):

```bash
# 1. Descargar la copia de R2 (con @aws-sdk/client-s3 apuntando a R2) a backup.dump
# 2. Postgres temporal
docker run -d --rm --name pgtest -e POSTGRES_HOST_AUTH_METHOD=trust -p 55432:5432 postgres:17
# 3. Restaurar (los errores de roles/RLS de Supabase son normales aquí)
pg_restore -h 127.0.0.1 -p 55432 -U postgres -d postgres --no-owner --no-acl --schema=public backup.dump
psql -h 127.0.0.1 -p 55432 -U postgres -d postgres -c "select count(*) from profiles;"
docker rm -f pgtest
```

**Restaurar en producción** (¡sobrescribe datos!):

```bash
export PGPASSWORD='<DB_PASSWORD>'
pg_restore --clean --if-exists --no-owner --no-acl -d "$DATABASE_URL" backup.dump
# o solo una tabla:  pg_restore -d "$DATABASE_URL" -t profiles backup.dump
```

## Notificaciones push (PWA)

- Requiere **`web-push`** en `media-service` (`npm install --prefix media-service`).
- Claves **VAPID**: generar con `npx web-push generate-vapid-keys`; van en
  `media-service/.env` (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
  `VAPID_SUBJECT`) y la **pública** también en `.env`
  (`VITE_VAPID_PUBLIC_KEY`; se incrusta en el build).
- El **service worker** (`public/sw.js`) muestra los avisos; el envío lo hace
  `notify-events.mjs` a las suscripciones de `push_subscriptions`.

## Apache (vhost principal)

- DocumentRoot → `/var/www/villadeciria-web`, `FallbackResource /index.html` (SPA).
- `/assets` no usa el fallback de la SPA: un chunk antiguo devuelve **404**, no
  `index.html`; los assets llevan caché **immutable** y `index.html`/`sw.js` se
  revalidan siempre. La app además recarga una vez si detecta un chunk antiguo.
- Proxies: `/api/media` → 8100, `/api/chat` → 8099, `/api/chat-n8n` → 5678,
  `/Libreria` → 8090; alias `/matomo`.
- Cabeceras: HSTS, CSP, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy.
- `AddType application/manifest+json .webmanifest`.

## systemd

- `villadeciria-media.service`: corre el media-service (User=chronosdrift01,
  `media-service/.env`).
- `villadeciria-notify.timer`: ejecuta `notify-events.mjs` cada 2 min
  (email **y push**, y vigilancia/avisos del bot de incidencias).
- `villadeciria-telegram.service`: bot de comandos (`@VillaDeCiriaBot`).
- `villadeciria-reindex.timer`: reindexa la base de conocimiento del asistente
  (Qdrant) **cada día** a las 04:30 (`assistant/ingest_knowledge.py`).
- `chat-api.service`: `assistant/chat_api.py` (Python, **`127.0.0.1:8099`** vía
  `CHAT_HOST`), con las variables en `assistant/.env` (gitignored). Se instala
  con `./deploy/publish-ai.sh`. Existe un objetivo opcional de test
  (`./deploy/publish-ai.sh test`, `chat-api-test`, `:8199`) para probar cambios
  del asistente sin tocar producción.

```bash
systemctl status villadeciria-media
systemctl list-timers villadeciria-notify.timer
journalctl -u villadeciria-media -n 30 --no-pager
```

## Vigilancia (monitorización)

- **Bot de incidencias (@VillaDeCiriaOpsBot)**: `notify-events.mjs` (cada 2 min)
  comprueba la **página web**, servicios HTTP (media, chat, n8n, OpenWA) y
  unidades systemd (media, telegram, chat-api, apache2); avisa también de la
  **sesión de OpenWA** (desconexión, recordatorio `WA_ALERT_REMINDER_HOURS` = 12 h
  y recuperación), publicaciones/correos/copias fallidas. Requiere
  `ALERT_TELEGRAM_BOT_TOKEN` + `ALERT_TELEGRAM_CHAT_ID` (si este último está
  vacío usa `TELEGRAM_CHAT_ID`). Estados en `media-service/.{health-state,
  alert-state.json,wa-session-state}` (gitignored). Prueba: `/admin/estado` o
  `POST /api/media/alert-test`. Ver [`docs/MONITORIZACION.md`](MONITORIZACION.md).
- **Salud pública**: `https://villadeciria.com/api/media/health` (responde
  `{"ok":true,"bucket":"villadeciria-web"}`). Úsala en un monitor **externo**
  (UptimeRobot, BetterStack, etc.) para saber si la web se cae aunque el propio
  servidor no pueda avisar.
- **Heartbeat (dead man's switch)**: define `HEALTHCHECK_URL` (p. ej. de
  [healthchecks.io](https://healthchecks.io)) en `media-service/.env`; el timer
  hace ping en cada pasada y, si el servidor se para, el servicio externo avisa.
- **Consulta manual**: panel `/admin/estado` o bot `/estado`.

> Guía paso a paso (UptimeRobot, healthchecks.io y pruebas) en
> [`docs/MONITORIZACION.md`](MONITORIZACION.md).

## SEO

- `public/robots.txt` y `public/sitemap.xml` (páginas principales). En
  `index.html`: Open Graph + Twitter + JSON-LD `WebSite`. Por ruta:
  `canonical` y `og:url` (JS); y JSON-LD `Event` en el detalle de cada evento.
- **Google Search Console**: da de alta el sitio en
  <https://search.google.com/search-console> (verificación por registro **DNS
  TXT** del dominio o subiendo el archivo HTML) y envía el sitemap
  `https://www.villadeciria.com/sitemap.xml`.
- **Bing Webmaster Tools**: <https://www.bing.com/webmasters> (puede importar
  desde Google Search Console).
- Es una **SPA**: Google ejecuta JavaScript y ve el JSON-LD de los eventos. Para
  las **redes sociales** (que no ejecutan JS) el vhost reenvía a los bots las
  peticiones de `/eventos/:id` al media-service (`GET /og/evento/:id`), que
  devuelve HTML con **Open Graph del evento** (nombre, descripción e imagen) y
  redirige a las personas a la ficha normal.

## Configuración (.env)

- `VilladeciriaWeb/.env` (gitignored): `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_ANON_KEY`, `VITE_MEDIA_API`, `VITE_VAPID_PUBLIC_KEY` y
  `VITE_TURNSTILE_SITE_KEY` (CAPTCHA; vacío = desactivado).
  Opcionales (tests E2E): `E2E_EMAIL`, `E2E_PASSWORD`, `E2E_ADMIN_EMAIL`,
  `E2E_ADMIN_PASSWORD`.
- `media-service/.env` (gitignored): R2 (`R2_*`, incl. `R2_PUBLIC_DEV_URL`
  para servir imágenes si la API S3 está bloqueada), `SUPABASE_*`
  (incl. `SUPABASE_SECRET_KEY`), `MAIL_USER`, `MAIL_PSSWD` (contraseña de app de
  Gmail), **VAPID** (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`),
  **moderación IA** (`VISION_API_KEY` de Google AI Studio, `VISION_MODEL`),
  **WhatsApp** (`OPENWA_URL`, `OPENWA_API_KEY`, `OPENWA_SESSION_ID`,
  `WHATSAPP_GROUP_ID`, `WHATSAPP_WEBHOOK_SECRET`, `WHATSAPP_NOTIFY_GROUP`,
  `WHATSAPP_MEDIA_CHAT_IDS`), **Facebook** (`FB_PAGE_ID`, `FB_PAGE_TOKEN`, `FB_APP_ID`, `FB_APP_SECRET`,
  `IG_USER_ID`),   **informe de redes** (`SOCIAL_REPORT`, `SOCIAL_REPORT_DAY`,
  `SOCIAL_REPORT_HOUR`), **auto-publicación diaria** (`SOCIAL_AUTOPUBLISH`,
  `SOCIAL_AUTOPUBLISH_HOUR`) y
  **CAPTCHA** (`TURNSTILE_SECRET_KEY`; vacío = desactivado), **Telegram**
  avisos ([@VillaDeCiriaOpsBot](https://t.me/VillaDeCiriaOpsBot):
  `ALERT_TELEGRAM_BOT_TOKEN`, `ALERT_TELEGRAM_CHAT_ID`,
  `WA_ALERT_REMINDER_HOURS`, `LOTTERY_DIGEST_HOUR`) y operaciones
  ([@VillaDeCiriaBot](https://t.me/VillaDeCiriaBot): `TELEGRAM_BOT_TOKEN`;
  para `TELEGRAM_CHAT_ID`, escribe `/start` al bot y mira
  `https://api.telegram.org/bot<token>/getUpdates`) y **copia de seguridad**
  (`DATABASE_URL`, `PGPASSWORD`).

## CAPTCHA (Cloudflare Turnstile)

Igual que en GastosControl. Pasos (una vez):

1. Cloudflare → **Turnstile** → crear un widget para `villadeciria.com`
   (o añadir el dominio a uno existente) y copiar *Site Key* y *Secret Key*.
2. Supabase (proyecto de la web) → **Authentication → Bot and Abuse Protection**:
   activar **Turnstile** y pegar la *Secret Key*.
3. *Site Key* → `VilladeciriaWeb/.env` como `VITE_TURNSTILE_SITE_KEY`.
   *Secret Key* → `media-service/.env` (`TURNSTILE_SECRET_KEY`) **y** en el
   servicio `chat-api` (override de systemd: `TURNSTILE_SECRET_KEY`,
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`).
4. Desplegar: `./deploy/prod.sh` (web + media-service) y
   `./deploy/publish-ai.sh` (chat). El CSP ya permite `challenges.cloudflare.com`.
   Sin claves, el CAPTCHA queda desactivado (no rompe nada).

## n8n (respaldo del chat)

El webhook de n8n (`/webhook/villa-chat`) ya **no es público**: el respaldo del
chat lo llama el `media-service` a `127.0.0.1:5678` (con captcha o sesión) y
Apache bloquea `/webhook` desde fuera. Aplicar una vez:

```bash
./deploy/n8n-protect.sh   # añade el bloqueo y recarga Apache
```

## WhatsApp (grupo del pueblo, OpenWA)

Gateway de WhatsApp **autoalojado** ([OpenWA](https://www.open-wa.org)) para
enviar avisos al grupo del pueblo y registrar sus mensajes. Corre en **Docker**
y escucha **solo en `127.0.0.1:2785`** (nunca se expone directamente; el
`media-service` habla con él por HTTP). Ver `deploy/openwa/` (compose + README).

- Arranque: `cd deploy/openwa && docker compose up -d`.
- **Vincular el número** una vez por *pairing code* (ver `deploy/openwa/README.md`).
- Apache no necesita cambios: el **webhook** llega por el proxy existente
  `/api/media` → `media-service` (`POST /api/media/wa-webhook`, firmado con
  `X-OpenWA-Signature` HMAC-SHA256).
- El `media-service` expone `/wa-status`, `/wa-groups`, `/wa-messages`,
  `/wa-send` y `/wa-setup` (todos solo admin). El panel (**Panel → WhatsApp**)
  los usa.
- Los mensajes entrantes se guardan en `whatsapp_messages` (migración `0020`).

> Es una integración **no oficial** (cliente reverso). Usa un **número
> dedicado**, evita el spam y asume cierto **riesgo de baneo**.

## Facebook (publicar en la Página)

El calendario de redes publica de verdad en la **Página de Facebook** usando un
**Page Access Token** (`FB_PAGE_ID`, `FB_PAGE_TOKEN`; `FB_APP_ID`/`FB_APP_SECRET`
para renovar). Se obtiene en **Graph API Explorer** con los permisos
`pages_show_list`, `pages_manage_posts`, `pages_read_engagement`.

> Los tokens del Explorer **caducan**. La forma recomendada: coger el token de
> **usuario** del Explorer, cambiarlo por uno de **larga duración**
> (`/oauth/access_token?grant_type=fb_exchange_token&client_id=…&client_secret=…&fb_exchange_token=…`)
> y obtener el de la **Página** con `/me/accounts`. Ese token de página **no
> caduca**. (Alternativa "definitiva": **usuario del sistema** en Business Manager.)

**Instagram** (opcional): publicar por API requiere cuenta **Creator/Business**
**vinculada a la Página** y el permiso `instagram_content_publish` en el token.
El id de la cuenta se obtiene con `GET /{page-id}?fields=instagram_business_account`
y se guarda en `IG_USER_ID`. Instagram **exige imagen** (no admite solo texto).

**YouTube** (opcional): subir vídeos de la bandeja como **borrador/no listado**
(para editarlos en YouTube Studio). Requiere un **OAuth de Google** con el permiso
`.../auth/youtube.upload`: se guardan `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y
`GOOGLE_REFRESH_TOKEN` (este último se obtiene del flujo OAuth; se renueva solo).
`YOUTUBE_PRIVACY` = `unlisted` (por defecto), `private` o `public`.

## Imágenes (R2): servirlas desde el propio dominio

`r2.dev` es solo para desarrollo y **algunas redes lo bloquean**, así que las
imágenes se sirven a través del propio dominio (`villadeciria.com`), que sí es
alcanzable desde fuera:

- El `media-service` expone `GET /image/<clave>` (lee el objeto de R2 por su API
  S3 y lo devuelve con `Cache-Control`).
- Apache hace de proxy: `/media-img` → `127.0.0.1:8100/image`.
- `media-service/.env`: `R2_PUBLIC_URL=https://villadeciria.com/media-img` (las
  subidas nuevas devuelven esa URL).
- Migrar las URLs antiguas (script puntual ya aplicado en producción, se
  conserva archivado): `psql "$DATABASE_URL" -f scripts/archive/r2-own-domain.sql`.
- La CSP no cambia (las imágenes pasan a ser del mismo origen, `'self'`).

> Alternativa (opcional, a largo plazo): mover el DNS a Cloudflare y usar un
> dominio personalizado de R2 (`cdn.villadeciria.com`); ver
> `scripts/archive/r2-custom-domain.sql`.

### Subida directa a R2 (fotos de eventos)

Las fotos de eventos se suben **directamente a R2** desde el navegador con una
**URL firmada** (evita que el archivo pase por el servidor; útil si la red de
casa corta las subidas grandes). Requiere:

1. **CORS** en R2 (bucket → Settings → CORS Policy): permitir `PUT` desde
   `https://villadeciria.com`.
2. **CSP**: `connect-src` debe incluir `https://*.r2.cloudflarestorage.com`
   (ya está en el vhost).
3. `@aws-sdk/s3-request-presigner` instalado en `media-service`
   (`npm install --prefix media-service`).

## Rotar credenciales (recomendado)

Cambiar las claves que hayan podido exponerse. Orden sugerido:

1. **Supabase**: Project Settings → API → regenerar la **secret key** (y la anon
   si aplica). Actualiza `SUPABASE_SECRET_KEY` en `media-service/.env`.
2. **Base de datos**: Settings → Database → *Reset database password*; actualiza
   `PGPASSWORD` (y `DATABASE_URL` si cambia) en `media-service/.env` y en el
   runner de migraciones.
3. **Cloudflare R2**: R2 → *Manage API tokens* → crear uno nuevo y borrar el
   viejo; actualiza `R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY`.

### Capturas de la Ayuda

```bash
node --env-file=media-service/.env scripts/capturas-ayuda.mjs
# y, para subirlas a R2:
UPLOAD=1 node --env-file=media-service/.env scripts/capturas-ayuda.mjs
```

Genera `public/help/*.webp` (ignorado por git) y las sube a
`uploads/ayuda/`, que es de donde las sirve el manual. La sesión de las páginas
de usuario se crea con la clave de servicio de Supabase, sin CAPTCHA.
4. **Gmail**: cuenta → *Contraseñas de aplicación* → crear una nueva; actualiza
   `MAIL_PSSWD`.
5. **IA (Google AI Studio)**: crear clave nueva; actualiza `VISION_API_KEY` (y el
   override de `chat-api`).
6. **Meta / Google OAuth**: si se cree comprometido, regenerar el secreto de la
   app y volver a generar los tokens (Facebook/Instagram/YouTube).
7. **Telegram**: en [@BotFather](https://t.me/BotFather) → `/revoke` para
   regenerar el token del bot; actualiza `TELEGRAM_BOT_TOKEN` y
   `ALERT_TELEGRAM_BOT_TOKEN`. Y cambia `TELEGRAM_BOT_PASSPHRASE` (frase de
   `/clave`). El timer coge la config nueva en la siguiente pasada; reinicia
   `villadeciria-media` para la prueba desde el panel.
8. Reinicia `villadeciria-media` y `chat-api` tras cada cambio.

> Las claves viven en `.env` (gitignored) y en el override de systemd; nunca en el
> repo.

## Revertir

Copias de seguridad de vhosts: `/etc/apache2/sites-available/*.bak.prod`.
