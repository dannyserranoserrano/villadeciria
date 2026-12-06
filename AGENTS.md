# AGENTS.md — VilladeciriaWeb

Contexto del proyecto para agentes de IA que trabajen en este repositorio.
**Léelo antes de tocar código.**

## 1. Qué es

Web oficial del municipio de **Ciria (Soria)** + su app de eventos y quedadas
**AppKedamos**, en **un único proyecto Vite + React** con layout y estilo
compartidos. Backend: **Supabase** (Auth + PostgreSQL + RLS). Imágenes en
**Cloudflare R2**. Desplegada en `https://villadeciria.com`.

- Repo: `github.com/villadeciria-bot/VilladeciriaWeb` (privado).
- `kedamos.villadeciria.com` → redirige a `villadeciria.com/eventos`.
- Idioma de la UI: **español**. Público: vecinos del pueblo (móvil primero).

## 2. Stack

- **Frontend**: Vite 8, React 19, React Router 7, Tailwind 3 (`darkMode: "class"`).
- **Datos/Auth**: Supabase (`@supabase/supabase-js`) — RLS en todas las tablas.
- **Servicios** (en `media-service/`, Node/Express, systemd `villadeciria-media`):
  subida a **R2** con conversión a **WebP** (`sharp`, reescalado a máx. 1920 px y
  verificado), envío de correo (`nodemailer`, Gmail, con adjuntos) y endpoint de
  avisos. Expuesto en `/api/media` (Apache). Incluye **WhatsApp**: cliente del
  gateway **OpenWA** autoalojado (`whatsapp.js`; envía texto, imágenes, vídeos,
  audio o documentos al grupo, recibe
  por webhook HMAC en `/wa-webhook` y lo guarda en `whatsapp_messages`). El panel
  permite **reenviar** mensajes a varios grupos, **borrarlos** y **limpiar la
  lista**. Infra en `deploy/openwa/`.
- **Avisos automáticos**: `media-service/notify-events.mjs` + systemd timer
  `villadeciria-notify.timer` (cada 2 min). Incluye el **saludo diario con el
  tiempo** (previsión de Ciria, próximo evento y sugerencia rotativa; los
  viernes añade sábado y domingo), el **resumen diario de solicitudes de
  lotería** al oferente (email + push), una vez al día
  (`LOTTERY_DIGEST_HOUR`, por defecto 20:00), y el **aviso al comprador** cuando
  el organizador retira su compra (`lottery_removals`). También envía las
  **confirmaciones** de reservas/apuntes (`email_queue`) y **borra** los
  eventos/loterías ya pasados avisando al organizador. La vigilancia (web,
  servicios y sesión de OpenWA) va por el bot de incidencias; ver §2 y
  [`docs/MONITORIZACION.md`](docs/MONITORIZACION.md).
- **IA**: Ollama (`nomic-embed-text`) + Qdrant (`villadeciria`) + n8n
  (webhook `/api/chat-n8n`) con respaldo Python (`/api/chat`,
  `assistant/chat_api.py`, systemd `chat-api`).
  El widget usa **Python primero**, n8n como respaldo. El LLM se configura con
  `LLM_API_URL`/`LLM_API_KEY`/`LLM_MODEL` (por defecto **Google AI Studio**,
  `gemini-flash-lite-latest`).
- **CAPTCHA**: Cloudflare **Turnstile** (opcional) en login/registro/recuperación,
  en el **buzón de sugerencias** y en el **chat sin sesión**. Front
  (`VITE_TURNSTILE_SITE_KEY`) y servidor (`TURNSTILE_SECRET_KEY` en
  `media-service/.env` y en `chat-api`). Sin claves queda desactivado.
- **Servidor**: Apache (HTTPS, CSP), certbot.
- **Bot de operaciones (Telegram)**: `media-service/telegram-bot.mjs`
  (@VillaDeCiriaBot; systemd `villadeciria-telegram`). Comandos acotados (`/estado`, `/logs`, `/git`,
  `/tests`, `/backup`, `/deploy`, `/reindex`, `/prod`…) solo para el propietario
  (`TELEGRAM_CHAT_ID`), con `/clave` (`TELEGRAM_BOT_PASSPHRASE`) para los
  sensibles. Sin `shell`; `/deploy` usa el wrapper root-owned
  `/usr/local/sbin/villadeciria-publish` con una regla `sudoers` acotada
  (`deploy/sudoers-villadeciria-deploy`). El despliegue completo
  (`./deploy/prod.sh`) que toca Apache/systemd es manual. Ver
  [`docs/BOT_TELEGRAM.md`](docs/BOT_TELEGRAM.md).
- **Bot de incidencias (Telegram)**: `media-service/alerts.mjs` + `notify-events.mjs`
  (+ `wa-session-alert.mjs`) avisan por el bot **exclusivo @VillaDeCiriaOpsBot**
  (`ALERT_TELEGRAM_BOT_TOKEN` configurado; `ALERT_TELEGRAM_CHAT_ID` vacío →
  destino `TELEGRAM_CHAT_ID`) de la web, servicios HTTP (media/chat/n8n/OpenWA),
  unidades systemd (media, telegram, chat-api, apache2), publicaciones, correos
  encolados y copias fallidas, y sobre todo de la **sesión de OpenWA**
  (aviso al perder READY o al llevar `WA_WEBHOOK_STALE_HOURS` = 4 h sin mensajes,
  recordatorio cada `WA_ALERT_REMINDER_HOURS` = 12 h y aviso de recuperación). El bot de operaciones queda solo para comandos.
  Panel `/admin/estado` muestra ambos bots y botón de prueba
  (`POST /api/media/alert-test`, `alertTest()` en `src/lib/media.js`). Ver
  [`docs/MONITORIZACION.md`](docs/MONITORIZACION.md).

## 3. Comandos

```bash
npm install                 # deps del frontend
npm install --prefix media-service
npm run dev                 # dev server (http://localhost:3000)
npm run build               # build de producción (dist/)
npm run lint                # oxlint
npm run test                # unitarios (Vitest + Testing Library)
npm run test:e2e            # E2E (Playwright; usa Chrome local)
npm run smoke               # smoke de Supabase/R2/IA (node scripts/smoke.mjs)
npm run qa                  # pruebas de funcionamiento end-to-end (crea y borra datos)
npm run migrate:status      # estado de migraciones de BD (requiere DATABASE_URL)
npm run migrate             # aplica migraciones pendientes
```

Despliegue:
```bash
./deploy/publish.sh         # solo web (rápido, para iterar)
./deploy/prod.sh            # web + vhost + media service + timer de avisos
# IA (assistant/chat_api.py, systemd chat-api): ./deploy/publish-ai.sh
```

Tests E2E contra producción:
```bash
E2E_BASE_URL=https://villadeciria.com npx playwright test
# Activan los flujos autenticados (e2e/auth.spec.js). Cuentas de PRUEBA.
E2E_EMAIL=... E2E_PASSWORD=... npx playwright test
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npx playwright test
```

## 4. Estructura y convenciones

- **Alias `@` → `src`** (definido en `vite.config.js` y `vitest.config.js`).
- `src/lib/supabase.js`: cliente + `isConfigured`; soporta cookie de SSO si
  `VITE_AUTH_COOKIE_DOMAIN` está definido (en producción NO, usa localStorage).
- `src/lib/authContext.jsx`: `useAuth()` → `{ user, profile, isAdmin, signIn,
  signUp, signInWithOAuth, signInWithMagicLink, signOut, updatePassword,
  sendPasswordReset, refreshProfile }`.
- `src/lib/api.js`: datos de **Kedamos** (eventos, actividades, reservas,
  perfiles). `src/lib/siteApi.js`: datos del **sitio** (site_*, galería,
  comunidad, suscripción, reportes, stats). `src/lib/media.js`: subida/correo,
  estado del sistema y pruebas de Telegram (`getSystemStatus`, `telegramTest`,
  `alertTest`).
- `src/lib/useAuthGate.js`: `gate(action)` → exige sesión para abrir modales.
- `src/lib/useFlash.js`: avisos de éxito/error (`msg`/`error` + `ok`/`fail`/`reset`)
  para las páginas de administración; se muestran con
  `components/admin/Flash`.
- **Componentes compartidos**: `components/layout/Header|Footer|Layout`,
  `components/ProtectedRoute`, `components/EventForm`, `components/ThemeToggle`,
  `components/InstallPrompt`, `components/AppKedamos` (marca),
  `components/site/SpeechButton` (voz), `components/ErrorBoundary` (fallback) y
  `components/site/Collapsible` (ayuda/perfil).
- **Voz**: `src/lib/speech.js` centraliza la lectura en voz alta (play, pausa y
  continuación) y limpia Markdown antes de hablar.
- **Recuperación**: `src/lib/chunkRecovery.js` + `public/chunk-recovery.js`
  recargan una vez si el navegador conserva un index antiguo y pide un chunk que
  ya no existe; `ErrorBoundary` evita la pantalla en blanco.
- **Web**: `apps/web/pages/*` y `apps/web/components/*`. **Kedamos**:
  `apps/kedamos/pages/*`.
- Estilo: clases utilitarias de Tailwind + clases propias `.btn`, `.card`,
  `.input`, `.label` (en `src/index.css`), `.hero-section`, `.navbar-villa`,
  `.app-kedamos`, `.reveal` (en `src/styles/villa.css`).
- **Modo oscuro**: variantes `dark:` en clases base; `.dark` en `<html>`
  (ThemeToggle + script inline en `index.html`).

## 5. Modelo de datos (Supabase)

Tablas del sitio (`site_*`): `site_places`, `site_info`, `site_activities`,
`site_festivities`, `site_legal`, `site_videos`, `site_gallery`,
`site_gallery_categories`, `site_gallery_subcategories`, `community_links`,
`newsletter_subscriptions`, `content_reports`.
Tablas de la app: `profiles`, `activities`, `events` (columnas `icon`,
`notified`, `reminded`, `payment_method_id`), `reserves`, `event_images`.
Otras: `payment_methods` (Bizum/transferencia/en mano), `lottery_offers` y
`lottery_entries` (lotería), `push_subscriptions` (push PWA),
`polls`/`poll_votes` (encuestas y clasificación del quiz), `community_links`,
`newsletter_subscriptions`, `content_reports`, `moderation_flags` y
`whatsapp_messages` (grupo de WhatsApp vía OpenWA). Las tablas `messages` y
`world_neighbors` son herencia del antiguo chat/vecinos y ya no tienen rutas
activas en la web.

- **RLS en todas**. Escritura de `site_*`/`community_links` solo admin
  (`public.is_admin()`). `events`/`reserves`/`event_images` por dueño/creador.
  `profiles`: lectura solo **autenticados**; contadores públicos vía
  `public_stats()` (SECURITY DEFINER).
- Los esquemas se versionan como **migraciones** en `supabase/migrations/*.sql`
  (registro en `public.schema_migrations`); se aplican con `npm run migrate`
  (runner `scripts/migrate.mjs` + `psql`, URL en `DATABASE_URL`). Ver
  `docs/BASE_DE_DATOS.md`. El histórico antiguo está en `supabase/archive/`.

## 6. Roles y permisos

`profiles.role`: `0` usuario · `1` administrador · `2` propietario
(**`villadeciria@gmail.com`**, no degradable).

- `is_admin()` → `role >= 1` (contenido: actividades, galería, comunidad,
  avisos, reportes, métodos de pago, borrar cualquier evento).
- `is_owner()` → `role = 2` (usuarios y roles; solo el propietario).
- Usuario: inscribirse, crear/editar **sus** eventos, subir fotos de **sus**
  eventos, apuntarse a la lotería, editar su perfil.
- En el frontend: `useAuth().isAdmin` / `isOwner`; `ProtectedRoute` con
  `admin`/`owner`; el Panel (`/admin`) oculta lo de propietario.

## 7. Reglas para agentes

1. **Antes de commitear**: `npm run lint && npm run test && npx playwright test`.
2. **Un cambio = un commit** con mensaje descriptivo en español.
3. **No** hardcodear secretos. Van en `.env` (gitignored) o en
   `media-service/.env`. Nunca en el repo.
4. **No** editar `/var/www` ni Apache a mano sin script en `deploy/`.
5. Respetar el **estilo Villa de Ciria** (Pacifico en los títulos de sección y
   página de la web, Montserrat en el texto, azul `#2563eb`, navbar oscuro).
6. Contenido/negocio en español; mantener la coherencia de rutas.
7. Al añadir una tabla/política, documentarla en `docs/BASE_DE_DATOS.md`.
8. Al añadir una feature, actualizar `docs/FUNCIONALIDADES.md`, la lista de
   **Novedades** (`src/apps/web/helpContent.js`, con fecha y sin tecnicismos) y,
   si aplica, `AGENTS.md`.
9. **Seguridad**: no introducir `innerHTML`/`eval`; usar el cliente Supabase
   (parametrizado); respetar RLS; no exponer PII.

## 8. Estado actual

Completadas las fases de unificación, contenido a Supabase, R2, UI React,
login (Google/GitHub/mágico), gating por login, responsive, avisos por email y
push (PWA), galería (categorías/subcategorías/eventos), comunidad, moderación,
modo oscuro, confeti, quiz por niveles con clasificación, encuestas, refranes y
«¿Sabías que…?». **Galería** (`/galeria`) y **Mapa** (`/mapa`) son páginas
propias; el menú móvil incluye **Archivos históricos**, **Enlaces de interés** y
**Más opciones** (con redes sociales). **Usuarios** (panel) tiene contador,
lista plegable, filtros y ordenación. Sección de **Archivos históricos**
(`/historia`) con Catastro de Ensenada (1752), Madoz (1847), cartografía,
manuscritos de PARES (1492-1791), impresos, índice onomástico y lectura en voz
alta. Bots de Telegram (operaciones e incidencias), vigilancia de servicios
  y de la sesión de OpenWA, healthchecks.io y panel `/admin/estado` con pruebas
  de ambos bots. La app se recupera sola ante chunks antiguos. Pendientes en
[`docs/ROADMAP.md`](docs/ROADMAP.md).

## 9. Enlaces

- [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)
- [docs/ESTADO_ACTUAL.md](docs/ESTADO_ACTUAL.md)
- [docs/FUNCIONALIDADES.md](docs/FUNCIONALIDADES.md)
- [docs/BASE_DE_DATOS.md](docs/BASE_DE_DATOS.md)
- [docs/API_Y_DATOS.md](docs/API_Y_DATOS.md)
- [docs/ASISTENTE_IA.md](docs/ASISTENTE_IA.md)
- [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md)
- [docs/MONITORIZACION.md](docs/MONITORIZACION.md)
- [docs/BOT_TELEGRAM.md](docs/BOT_TELEGRAM.md)
- [docs/SEGURIDAD.md](docs/SEGURIDAD.md)
- [docs/ROADMAP.md](docs/ROADMAP.md)
