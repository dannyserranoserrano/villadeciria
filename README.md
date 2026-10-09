# Villa de Ciria — Web + AppKedamos

Web oficial del municipio de **Ciria (Soria)** y su aplicación de eventos y
quedadas, **AppKedamos**. Todo vive en **un único proyecto Vite + React** con
**Header, Footer y estilo compartidos**, backend en **Supabase** (Auth +
PostgreSQL + RLS) e imágenes en **Cloudflare R2**.

> Documentación detallada en [`docs/`](docs/). Para agentes de IA, ver
> [`AGENTS.md`](AGENTS.md).

## Características

- **Web informativa**: portada con hero, destacados (carrusel), galería
  multimedia, mapa interactivo (con vista 360°), información, servicios y
  actividades.
- **AppKedamos**: crear/apuntarse a eventos, actividades, reservas, perfil.
- **Autenticación** (Supabase): email/contraseña, **Google**, **GitHub**,
  enlace mágico y recuperación de contraseña.
- **Galería** con categorías y **subcategorías** gestionables, imágenes en R2 y
  vídeos de YouTube; sección **"Eventos realizados"**.
- **Panel de control (admin)**: actividades, usuarios, galería, avisos por
  email, comunidad y **reportes de contenido**.
- **Avisos automáticos** por email (nuevos eventos/actividades/galerías y
  recordatorios), con **preferencias por usuario**.
- **Asistente IA** (RAG: Ollama + Qdrant + LLM) con respaldo Python y n8n.
- **Modo oscuro**, animaciones, PWA instalable y **confeti**.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Vite 8 · React 19 · React Router 7 · Tailwind 3 |
| Datos/Auth | Supabase (PostgreSQL + RLS + Auth) |
| Imágenes | Cloudflare R2 (S3) + `sharp` (WebP) |
| Correo | nodemailer (Gmail) |
| IA | Ollama (`nomic-embed-text`) + Qdrant + n8n/LLM |
| Servidor | Apache (HTTPS) + systemd |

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
media-service/      servicio Node (R2 + WebP + correo + avisos)
supabase/           esquemas SQL (tablas + RLS)
e2e/ · src/**/*.test   tests (Playwright + Vitest)
deploy/             vhosts, systemd y scripts
docs/               documentación
```

## Rutas principales

| Ruta | Contenido |
|---|---|
| `/` | Portada |
| `/galeria`, `/mapa`, `/informacion`, `/servicios`, `/actividades`, `/comunidad` | Secciones |
| `/eventos`, `/eventos/:id` | AppKedamos (requiere sesión) |
| `/mis-reservas`, `/perfil`, `/eventos/nuevo` | Usuario |
| `/admin`, `/admin/*` | Panel de control (admin) |
| `/login`, `/registro`, `/legal/:slug` | Auth y legal |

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
```

Despliegue (ver [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md)):

```bash
./deploy/prod.sh    # publica la web, vhost, servicios y timer de avisos
```

## Documentación

- [Arquitectura](docs/ARQUITECTURA.md)
- [Funcionalidades](docs/FUNCIONALIDADES.md)
- [Base de datos](docs/BASE_DE_DATOS.md)
- [API y datos](docs/API_Y_DATOS.md)
- [Asistente IA](docs/ASISTENTE_IA.md)
- [Despliegue](docs/DESPLIEGUE.md)
- [Seguridad](docs/SEGURIDAD.md)
- [Roadmap / pendientes](docs/ROADMAP.md)

## Licencia

ISC (heredada). Proyecto de la comunidad de Ciria.
