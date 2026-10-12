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
| asistente IA | `chat_api.py` (systemd `chat-api`) + n8n (docker) + Qdrant + Ollama |

## DNS

- `*.villadeciria.com` (wildcard) → servidor. `kedamos.` y `n8n.` incluidos.
- `villadeciria.com` y `www.` → servidor.

## Scripts (`deploy/`)

| Script | Hace |
|---|---|
| `publish.sh` | Compila y copia `dist/` a producción (rápido, para iterar) |
| `prod.sh` | Build + media-service + **timer de avisos** + vhosts + reload |
| `deploy.sh` | (histórico) despliegue en entorno de pruebas |
| `villadeciria.com.conf` | vhost (SPA + proxies + CSP) |
| `kedamos-redirect*.conf` | redirección a `/eventos` |
| `villadeciria-media.service` | systemd del media-service |
| `villadeciria-notify.service` / `.timer` | avisos automáticos |
| IA (`deploy-ai.sh`) | En el repo `villaDeCiriaPRO`: copia `chat_api.py`/ingesta y reinicia `chat-api` |

### Desplegar

```bash
cd /home/chronosdrift01/Documents/github/VilladeciriaWeb
./deploy/publish.sh     # solo web
./deploy/prod.sh        # todo (web + vhost + servicios + timer)
```

> `prod.sh` **no** instala dependencias de `media-service`. Si cambian
> (p. ej. se añadió `web-push`), ejecuta antes
> `npm install --prefix media-service`.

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
- Proxies: `/api/media` → 8100, `/api/chat` → 8099, `/api/chat-n8n` → 5678,
  `/Libreria` → 8090; alias `/matomo`.
- Cabeceras: HSTS, CSP, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy.
- `AddType application/manifest+json .webmanifest`.

## systemd

- `villadeciria-media.service`: corre el media-service (User=chronosdrift01,
  `media-service/.env`).
- `villadeciria-notify.timer`: ejecuta `notify-events.mjs` cada 2 min
  (email **y push**).
- `chat-api.service`: `chat_api.py` (Python, **`127.0.0.1:8099`** vía
  `CHAT_HOST`), con `ZEN_API_KEY`/`ZEN_MODEL` en un override.

```bash
systemctl status villadeciria-media
systemctl list-timers villadeciria-notify.timer
journalctl -u villadeciria-media -n 30 --no-pager
```

## Configuración (.env)

- `VilladeciriaWeb/.env` (gitignored): `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_ANON_KEY`, `VITE_MEDIA_API`, `VITE_VAPID_PUBLIC_KEY`.
  Opcionales (tests E2E): `E2E_EMAIL`, `E2E_PASSWORD`, `E2E_ADMIN_EMAIL`,
  `E2E_ADMIN_PASSWORD`.
- `media-service/.env` (gitignored): R2 (`R2_*`), `SUPABASE_*`
  (incl. `SUPABASE_SECRET_KEY`), `MAIL_USER`, `MAIL_PSSWD` (contraseña de app de
  Gmail) y **VAPID** (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`).

## Imágenes (R2): dominio propio

El bucket se sirve por defecto en `pub-….r2.dev`, que es **solo para
desarrollo** y Cloudflare puede limitarlo o bloquearlo. Para producción se
recomienda un **dominio personalizado** (gratis):

1. En Cloudflare → R2 → tu bucket → **Settings → Custom Domains** →
   *Connect Domain* → `cdn.villadeciria.com`.
2. En `media-service/.env`: `R2_PUBLIC_URL=https://cdn.villadeciria.com` y
   `sudo systemctl restart villadeciria-media`.
3. Migrar las URLs antiguas de la base de datos:
   `psql "$DATABASE_URL" -f scripts/r2-custom-domain.sql`.
4. La CSP del vhost ya incluye `https://cdn.villadeciria.com` en `img-src`.

## Revertir

Copias de seguridad de vhosts: `/etc/apache2/sites-available/*.bak.prod`.
