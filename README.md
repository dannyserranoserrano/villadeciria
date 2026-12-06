# Villa de Ciria — Web + AppKedamos

Web oficial del municipio de **Ciria (Soria)** y su aplicación de eventos y
quedadas, **AppKedamos**. Todo vive en **un único proyecto Vite + React** con
**Header, Footer y estilo compartidos**, backend en **Supabase** (Auth +
PostgreSQL + RLS) e imágenes en **Cloudflare R2**.

> Documentación detallada en [`docs/`](docs/). Para agentes de IA, ver
> [`AGENTS.md`](AGENTS.md).

## Características

- **Web informativa**: portada con hero, banner de AppKedamos, lugares
  destacados, información de la villa, «El pueblo en un vistazo» y «Qué hacer en
  Ciria». Galería y mapa son páginas propias (`/galeria`, `/mapa`).
- **AppKedamos**: crear/apuntarse a eventos, actividades, reservas, perfil.
- **Autenticación** (Supabase): email/contraseña, **Google**, **GitHub**,
  enlace mágico y recuperación de contraseña.
- **Galería** con categorías y **subcategorías** gestionables, imágenes en R2 y
  vídeos de YouTube; sección **"Eventos realizados"**. El visor de fotos recorre
  solo la subcategoría abierta.
- **Panel de control (admin)**: tipos de actividad, usuarios, galería, avisos,
  comunidad, WhatsApp, reportes, métodos de pago y **encuestas**.
- **Avisos automáticos** por email y **notificaciones push (PWA)**, con
  **preferencias por usuario**, y publicación opcional en el **grupo de
  WhatsApp** del pueblo (gateway autoalojado **OpenWA**).
- **Bot de incidencias (Telegram)**: @VillaDeCiriaOpsBot avisa de caídas de la
  web, servicios (HTTP y systemd), fallos de publicación/correo/copia y,
  sobre todo, de la **sesión de OpenWA**; el panel `/admin/estado` permite
  enviar una prueba. healthchecks.io ya hace heartbeat.
- **Comunidad**: grupos de WhatsApp, **encuestas**, **quiz** con clasificación y
  **redes sociales** (en el menú móvil y en el pie).
- **Buzón de sugerencias** (ventana emergente): los vecinos proponen mejoras o
  avisan de errores sin registrarse; llega por correo al pueblo.
- **Lotería** (ofertas y apuntes), **métodos de pago** y **roles**
  (usuario/admin/propietario).
- **Asistente IA** (RAG: Ollama + Qdrant + LLM) con respaldo Python y n8n.
- **Modo oscuro**, animaciones, PWA instalable, **confeti**, **lectura en voz
  alta** (con pausa/continuación) y **juegos y curiosidades** (quiz, refrán,
  «¿Sabías que…?» e imagen del día).

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Vite 8 · React 19 · React Router 7 · Tailwind 3 |
| Datos/Auth | Supabase (PostgreSQL + RLS + Auth) |
| Imágenes | Cloudflare R2 (S3) + `sharp` (WebP) |
| Correo | nodemailer (Gmail) |
| Push | web-push (VAPID) + service worker |
| WhatsApp | OpenWA (gateway autoalojado, Docker) + webhook HMAC |
| IA | Ollama (`nomic-embed-text`) + Qdrant + n8n/LLM |
| Servidor | Apache (HTTPS) + systemd |
| Avisos/monitorización | Telegram: bots de operaciones e incidencias · healthchecks.io (UptimeRobot pendiente) |

## Estructura

```
src/
├── lib/            supabase, authContext, api (kedamos), siteApi (web), media, format, confetti, logger
├── components/     layout/ (Header/Footer/Layout), site/ (widgets), ThemeToggle, InstallPrompt, EventForm…
├── apps/
│   ├── web/        páginas de la web (WebHome, Galeria, Mapa, Comunidad…) y componentes
│   └── kedamos/    app de eventos (Events, EventDetail, Perfil, Admin…)
├── styles/villa.css
└── App.jsx         rutas
media-service/      servicio Node (R2 + WebP + correo + avisos + push + WhatsApp/OpenWA)
assistant/          asistente IA (Python RAG: Ollama + Qdrant + LLM)
supabase/           migraciones SQL (migrations/) + histórico (archive/)
scripts/            smoke y runner de migraciones (migrate.mjs)
e2e/ · src/**/*.test   tests (Playwright + Vitest)
deploy/             vhosts, systemd y scripts
docs/               documentación
```

## Rutas principales

| Ruta | Contenido |
|---|---|
| `/` | Portada |
| `/galeria`, `/mapa` | Galería multimedia y mapa interactivo |
| `/comunidad`, `/calendario` | Grupos de WhatsApp y calendario de eventos |
| `/historia`, `/historia/indice` | Archivos históricos e índice onomástico |
| `/ayuda` | Ayuda: manual con capturas, guía y novedades |
| `/eventos`, `/eventos/:id` | AppKedamos (consulta pública; inscribirse requiere sesión) |
| `/mis-reservas`, `/perfil`, `/eventos/nuevo`, `/loteria` | Usuario (sesión) |
| `/admin`, `/admin/*` | Panel de control (admin/propietario); `/admin/estado`, salud de los bots |
| `/login`, `/registro`, `/legal/:slug` | Auth y legal |
| `/informacion`, `/actividades` | Redirigen a sus secciones de la portada; `/servicios` a `/` |

## Puesta en marcha

```bash
npm install
npm install --prefix media-service
cp .env.example .env               # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
npm run dev                        # http://localhost:3000
```

Tests:

```bash
npm run test        # unitarios (Vitest)
npm run test:e2e    # E2E (Playwright)
npm run smoke       # smoke de APIs/IA
npm run migrate:status   # estado de migraciones de BD
```

Despliegue (ver [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md)):

```bash
./deploy/prod.sh    # publica la web, vhost, servicios y timer de avisos
```

## Documentación

- [Arquitectura](docs/ARQUITECTURA.md)
- [Estado actual](docs/ESTADO_ACTUAL.md)
- [Monitorización](docs/MONITORIZACION.md)
- [Bot de Telegram](docs/BOT_TELEGRAM.md)
- [Funcionalidades](docs/FUNCIONALIDADES.md)
- [Base de datos](docs/BASE_DE_DATOS.md)
- [API y datos](docs/API_Y_DATOS.md)
- [Asistente IA](docs/ASISTENTE_IA.md)
- [Despliegue](docs/DESPLIEGUE.md)
- [Seguridad](docs/SEGURIDAD.md)
- [Roadmap / pendientes](docs/ROADMAP.md)

## Licencia

ISC (heredada). Proyecto de la comunidad de Ciria.
