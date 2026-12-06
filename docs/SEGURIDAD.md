# Informe de seguridad — VilladeciriaWeb

Fecha: 2026-10-10 · **Revisado: 2026-12-06** (bot de incidencias, vigilancia de OpenWA, visor de revisión) · Alcance: web pública (`villadeciria.com`), app Kedamos,
servicios (media/R2, correo, asistente IA), Supabase (Auth + Postgres + RLS) y
Apache.

## 1. Metodología

- Revisión de cabeceras HTTP en producción.
- Auditoría de dependencias (`npm audit`).
- Revisión de RLS y políticas en Supabase (`pg_policies`, `pg_tables`).
- Pruebas de acceso con la clave pública (anon) contra la API REST.
- Revisión de código (XSS, SQL, secretos, almacenamiento de sesión).
- Comprobación de puertos/servicios en escucha y accesibilidad.
- Pruebas funcionales automatizadas (~32 unit; ver `npm run test`).

## 2. Resumen ejecutivo

El proyecto parte de una base sólida: **toda la base de datos usa RLS**,
las consultas van **parametrizadas** (cliente Supabase), **no hay XSS**
conocido (sin `innerHTML`/`eval`/`dangerouslySetInnerHTML`), **no hay secretos
versionados**, HTTPS con **cabeceras de seguridad fuertes** y los endpoints
sensibles (media, avisos) exigen autenticación/rol.

Riesgos principales: **lectura pública de perfiles** (PII), **endpoints de chat
públicos** (abuso de coste), **servicios escuchando en 0.0.0.0** (exposición de
red) y **sesión en localStorage**. Ninguno es crítico con la configuración
actual (NAT solo reenvía 80/443), pero conviene corregirlos.
**Estado actual:** perfiles, servicios y CSP ya corregidos; el chat público se
mitiga con rate limiting (ver §3 y §5).

Severidad: 🔴 Alta · 🟠 Media · 🟡 Baja · ✅ Correcto.

## 3. Hallazgos

### H1 — ✅ Lectura pública de perfiles (PII) — RESUELTO
- **Era:** `GET /rest/v1/profiles` con anon devolvía nombre/apellidos/ciudad de
  todos los usuarios.
- **Solución:** `profiles_select` restringido a **usuarios autenticados**; los
  contadores públicos usan la función `public_stats()` (SECURITY DEFINER) que
  devuelve solo números, sin exponer filas.

### H2 — 🟠 Endpoints de chat públicos (abuso/coste)
- **Evidencia:** `POST /api/chat` (Python) exige Turnstile sin sesión y limita
  a 20 req/60 s por IP; `/api/media/chat-n8n` exige **sesión o CAPTCHA** y aplica
  `rateLimit(30)`; el webhook de n8n no es público.
- **Impacto residual:** coste si se abusa con tokens válidos.
- **Estado:** 🟡 mitigado.

### H3 — ✅ Servicios escuchando en 0.0.0.0 — RESUELTO
- **Era:** Qdrant (6333/6334), Ollama (11434), Postgres (5432), chat_api
  (8099), n8n (5678) y Portainer (8000/9443) escuchaban en todas las interfaces.
- **Estado verificado:** **Qdrant, Ollama, Postgres y n8n** escuchan ya en
  `127.0.0.1`. **Portainer** recreado con `-p 127.0.0.1:9443:9443` (solo local).
  **chat_api** pasa a `127.0.0.1` en código (`CHAT_HOST`, por defecto
  `127.0.0.1`) — desplegado con `./deploy/publish-ai.sh`.
- **Nota:** `ufw` activo y el servidor tras NAT (solo 80/443 reenviados); además
  hay **Tailscale** para acceso privado. Otros servicios del host (Samba/Plex/
  Synergy) son de uso doméstico y se dejan como están a propósito.
- **Recomendación restante:** ejecutar `sudo ./deploy/hardening.sh` si aún no se
  hizo (deja constancia en ufw/Ollama/Postgres).

### H4 — 🟠 Sesión de Supabase en localStorage — EVALUADO (no aplicable httpOnly)
- **Evidencia:** `src/lib/supabase.js` usa el almacenamiento por defecto
  (localStorage) salvo que se configure cookie (`VITE_AUTH_COOKIE_DOMAIN`).
- **Impacto:** si apareciera un XSS, el token podría robarse. (No se ha
  encontrado XSS.)
- **Evaluación de cookies httpOnly:** **no es viable** con la arquitectura
  actual. La app es una **SPA estática** servida por Apache y usa el **cliente
  Supabase en el navegador**, que necesita *leer* el token para autenticar las
  peticiones y refrescarlo. Una cookie `httpOnly` (inaccesible desde JS) exige
  mover la sesión a un **capa de servidor** (SSR/edge con `@supabase/ssr` y
  rutas de login/refresh), lo que supondría reescribir auth y despliegue
  (dejar de ser estático) — desproporcionado para este proyecto. La opción de
  cookie actual (SSO) **no** es `httpOnly` (la escribe JS), así que no añade esa
  garantía.
- **Mitigaciones adoptadas:** CSP estricta **sin `unsafe-inline`** en scripts
  (H5), sin XSS conocido, JWT de vida corta con **rotación** (refresh),
  `SameSite=Lax` + `Secure` si se usa cookie, y HTTPS/HSTS.
- **Recomendación:** mantener localStorage + CSP estricta; revisar si en el
  futuro se adopta SSR.

### H5 — ✅ CSP con `unsafe-inline` en scripts — RESUELTO
- **Era:** `script-src 'self' 'unsafe-inline' ...`.
- **Causa:** script inline anti-parpadeo del tema.
- **Solución:** el script se movió a `public/theme-init.js` y se quitó
  `'unsafe-inline'` de `script-src` (queda `script-src 'self' https://cdn.jsdelivr.net`).
  Se mantiene `style-src 'unsafe-inline'` (React usa estilos en línea).

### H6 — 🟡 media-service sin rate limiting y CORS abierto
- **Evidencia:** `app.use(cors())` y sin límite de peticiones.
- **Estado:** **rate limiting añadido** (`/upload` 40/min, `/upload-event`
  20/min, `/notify` 5/min, etc.). CORS acotado en `media-service/server.js` a
  `https://villadeciria.com`, `www` y `http://localhost:3000`.
- **Estado:** ✅ aplicado.

### H7 — 🟡 Registro abierto en Supabase
- **Evidencia:** `disable_signup: false`.
- **Mitigación existente:** confirmación de email activada.
- **Recomendación:** mantener; opcional CAPTCHA en el registro.

### H8 — ✅ Dependencias
- Web: 0 vulnerabilidades. Media-service: **0** tras actualizar `sharp`
  (0.35.5) y `nodemailer` (10.0.16).

## 4. Controles correctos (verificados)

- ✅ **RLS activado en todas las tablas** (0 tablas sin RLS).
- ✅ **Escrituras restringidas** a admin/creador (políticas `is_admin()` /
  `auth.uid()`); `INSERT` anónimo bloqueado (401).
- ✅ `newsletter_subscriptions` y `content_reports` **no** legibles por anon.
- ✅ **Media-service** exige JWT y rol admin (`/upload`, `/notify`, `/list`);
  `/upload-event` exige sesión. Sin token → 401.
- ✅ **WhatsApp (OpenWA)**: gateway en **`127.0.0.1:2785`** (no expuesto a
  Internet), protegido con **API key**; los endpoints `wa-*` exigen admin (JWT) y
  el **webhook** entrante se verifica con **HMAC-SHA256** (`X-OpenWA-Signature`,
  `timingSafeEqual`). Los mensajes se guardan en `whatsapp_messages` (RLS: solo
  admin lee).
- ✅ **CAPTCHA (Cloudflare Turnstile)** opcional: en login/registro/recuperación
  (token a Supabase Auth), en el **buzón de sugerencias** y en el **chat sin
  sesión** (verificación en servidor con la Secret Key, `siteverify`). El CSP
  permite `challenges.cloudflare.com`.
- ✅ **Webhook de n8n no público**: el respaldo del chat (`/api/media/chat-n8n`)
  lo llama el `media-service` a `127.0.0.1:5678` y Apache **bloquea `/webhook`
  desde fuera** (`deploy/n8n-protect.sh`).
- ✅ **Sin secretos versionados** (`.env` en `.gitignore`; solo `.env.example`).
- ✅ **Cabeceras**: HSTS (preload), CSP, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy.
- ✅ **Sin SQL crudo** en el front (cliente Supabase parametrizado).
- ✅ **Sin XSS** evidente (React escapa; sin `innerHTML`/`eval`).
- ✅ **Correos** enviados con credenciales de app de Gmail (no contraseña real).
- ✅ **Dos bots de Telegram** diferenciados: operaciones (`TELEGRAM_BOT_TOKEN`)
  e incidencias (`ALERT_TELEGRAM_BOT_TOKEN`); este último avisa de web, servicios
  HTTP, unidades systemd y sesión de OpenWA. `/api/media/alert-test` exige admin.
- ✅ **Archivos de estado** (`.health-state`, `.alert-state.json`,
  `.wa-session-state`, `.lottery-digest`, `.daily-weather*`) gitignored; sin secretos.

## 5. Recomendaciones priorizadas

| Prioridad | Acción | Estado |
|---|---|---|
| Alta | Bindear Qdrant/Ollama/Postgres/chat/n8n/Portainer a localhost | ✅ (chat: publish-ai.sh) |
| Alta | Rate limiting en media-service y chat | ✅ |
| Media | Restringir la lectura pública de perfiles (PII) | ✅ (`public_stats`) |
| Media | CORS acotado en media-service | ✅ |
| Media | Diferenciar bot de operaciones y de incidencias; vigilar sesión OpenWA | ✅ |
| Media | Rotar `ALERT_TELEGRAM_BOT_TOKEN` si se rotó el bot | pendiente (usuario) |
| Baja | Quitar `unsafe-inline` de la CSP | ✅ (`theme-init.js`) |
| Baja | Valorar cookies httpOnly para la sesión | evaluado (no viable en SPA; CSP estricta) |
| — | **Rotar credenciales** que pasaron por chat | pendiente (usuario) |

## 6. Conclusión

No se han encontrado vulnerabilidades críticas explotables desde Internet con
la configuración actual (NAT solo expone 80/443, con HTTPS y CSP). Las mejoras
propuestas son de **endurecimiento** (defensa en profundidad) y de **privacidad**
(perfiles). Con las acciones de prioridad Alta y Media el nivel de seguridad
sería alto.
