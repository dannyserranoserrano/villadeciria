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
- `villadeciria-notify.timer`: ejecuta `notify-events.mjs` cada 2 min.
- `chat-api.service`: `chat_api.py` (Python, puerto 8099), con
  `ZEN_API_KEY`/`ZEN_MODEL` en un override.

```bash
systemctl status villadeciria-media
systemctl list-timers villadeciria-notify.timer
journalctl -u villadeciria-media -n 30 --no-pager
```

## Configuración (.env)

- `VilladeciriaWeb/.env` (gitignored): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- `media-service/.env` (gitignored): R2 (`R2_*`), `SUPABASE_*`
  (incl. `SUPABASE_SECRET_KEY`), `MAIL_USER`, `MAIL_PSSWD` (contraseña de app de
  Gmail).

## Revertir

Copias de seguridad de vhosts: `/etc/apache2/sites-available/*.bak.prod`.
