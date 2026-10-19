# Dónde está esto y qué hay aquí

Este repositorio es la **web oficial de la Villa de Ciria** y su app de eventos
y quedadas (**AppKedamos**). Un único proyecto **Vite + React** con backend
**Supabase** y un servicio de medios en **Node**.

- **Repositorio**: https://github.com/villadeciria-bot/VilladeciriaWeb

## Qué contiene esta carpeta

- `src/` — frontend (Vite + React 19): web pública (`apps/web`) y app de
  eventos `AppKedamos` (`apps/kedamos`).
- `media-service/` — servicio Node/Express: imágenes a **R2** (WebP), correo,
  **WhatsApp** (OpenWA), **redes sociales** y **avisos automáticos**
  (`notify-events.mjs`).
- `supabase/migrations/` — migraciones de la base de datos.
- `deploy/` — scripts y configs de despliegue (Apache, systemd, OpenWA, n8n).
- `docs/` — documentación. `e2e/` y `scripts/` — pruebas y utilidades.

## Dónde está desplegado

| Qué | Dónde | URL |
| --- | --- | --- |
| Web — **producción** | `/var/www/villadeciria-web` (vhost `villadeciria.com.conf`) | https://www.villadeciria.com |
| Web — **test** | `/var/www/villadeciria-test` (vhost `test-le-ssl.conf`) | https://test.villadeciria.com |
| Servicio de medios (`villadeciria-media`) | `127.0.0.1:8100` (proxy Apache) | https://villadeciria.com/api/media |
| Imágenes | proxy `/media-img` → media-service | https://villadeciria.com/media-img/… |
| Avisos automáticos (`villadeciria-notify.timer`) | cada 2 min | — |
| App de eventos | integrada en la web | https://villadeciria.com/eventos |
| Asistente IA (chat) | `assistant/` (systemd `chat-api`, `127.0.0.1:8099`) | https://villadeciria.com/api/chat |

### Desplegar

```bash
./deploy/publish.sh   # solo la web (rápido)
./deploy/prod.sh      # web + vhost + media-service + timer de avisos
```

> La app de eventos antes vivía en `kedamos.villadeciria.com`; ese dominio ahora
> **redirige** a `villadeciria.com/eventos`.
