# Informe de seguridad — VilladeciriaWeb

Fecha: 2026-10-10 · Alcance: web pública (`villadeciria.com`), app Kedamos,
servicios (media/R2, correo, asistente IA), Supabase (Auth + Postgres + RLS) y
Apache.

## 1. Metodología

- Revisión de cabeceras HTTP en producción.
- Auditoría de dependencias (`npm audit`).
- Revisión de RLS y políticas en Supabase (`pg_policies`, `pg_tables`).
- Pruebas de acceso con la clave pública (anon) contra la API REST.
- Revisión de código (XSS, SQL, secretos, almacenamiento de sesión).
- Comprobación de puertos/servicios en escucha y accesibilidad.
- Pruebas funcionales automatizadas (14 unit + 22 E2E).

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

Severidad: 🔴 Alta · 🟠 Media · 🟡 Baja · ✅ Correcto.

## 3. Hallazgos

### H1 — 🟠 Lectura pública de todos los perfiles (PII)
- **Evidencia:** `GET /rest/v1/profiles` con la clave anon devuelve `name`,
  `surname`, `city`, `role` de **todos** los usuarios.
- **Causa:** política `profiles_select using (true)`.
- **Impacto:** enumeración de vecinos y ciudades (datos personales).
- **Recomendación:** exponer solo lo necesario (p. ej. una vista `public_profiles`
  con `name`/`surname` para participantes) y restringir el resto a autenticados.

### H2 — 🟠 Endpoints de chat públicos (abuso/coste)
- **Evidencia:** `POST /api/chat` (Python) y `POST /api/chat-n8n` (n8n) son
  públicos. El Python limita a 20 req/60s por IP; **n8n no limita**.
- **Impacto:** uso abusivo del modelo (coste/DoS).
- **Recomendación:** rate limiting en Apache/n8n, CAPTCHA, o exigir sesión.

### H3 — 🟠 Servicios escuchando en 0.0.0.0
- **Evidencia:** Qdrant (6333/6334), Ollama (11434), Postgres (5432),
  chat_api (8099), n8n (5678) y Portainer (8000/9443) escuchan en todas las
  interfaces.
- **Impacto:** expuestos en la red local/LAN; Qdrant y Ollama **sin
  autenticación**. (Comprobado: no accesibles por la IP pública → el NAT solo
  reenvía 80/443, lo que reduce el riesgo.)
- **Recomendación:** bindear a `127.0.0.1` (Docker `-p 127.0.0.1:...`) y/o
  firewall (ufw) denegando esos puertos salvo localhost.

### H4 — 🟠 Sesión de Supabase en localStorage
- **Evidencia:** `src/lib/supabase.js` usa el almacenamiento por defecto
  (localStorage) salvo que se configure cookie (`VITE_AUTH_COOKIE_DOMAIN`).
- **Impacto:** si apareciera un XSS, el token podría robarse. (No se ha
  encontrado XSS.)
- **Recomendación:** valorar cookies httpOnly o mantener CSP estricta; el token
  se rota (JWT 1h + refresh).

### H5 — 🟡 CSP con `unsafe-inline` en scripts
- **Evidencia:** `script-src 'self' 'unsafe-inline' ...`.
- **Causa:** script inline anti-parpadeo del tema.
- **Recomendación:** moverlo a un fichero propio o usar hash/nonce y quitar
  `unsafe-inline`.

### H6 — 🟡 media-service sin rate limiting y CORS abierto
- **Evidencia:** `app.use(cors())` y sin límite de peticiones.
- **Impacto:** un usuario autenticado podría subir muchos archivos (coste R2).
- **Recomendación:** limitar subidas por usuario/tiempo y restringir CORS al
  dominio.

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
- ✅ **Sin secretos versionados** (`.env` en `.gitignore`; solo `.env.example`).
- ✅ **Cabeceras**: HSTS (preload), CSP, X-Frame-Options, X-Content-Type-Options,
  Referrer-Policy, Permissions-Policy.
- ✅ **Sin SQL crudo** en el front (cliente Supabase parametrizado).
- ✅ **Sin XSS** evidente (React escapa; sin `innerHTML`/`eval`).
- ✅ **Correos** enviados con credenciales de app de Gmail (no contraseña real).

## 5. Recomendaciones priorizadas

| Prioridad | Acción |
|---|---|
| Alta | Bindear Qdrant/Ollama/Postgres/chat/n8n/Portainer a localhost + firewall |
| Alta | Rate limiting en los endpoints de chat (n8n incluido) |
| Media | Restringir la lectura pública de perfiles (vista limitada) |
| Media | RLS/consulta pública de perfiles y minimizar PII |
| Media | Rate limiting y CORS acotado en media-service |
| Baja | Quitar `unsafe-inline` de la CSP |
| Baja | Valorar cookies httpOnly para la sesión |
| — | **Rotar credenciales** que pasaron por chat (Supabase secret, BD, R2, Gmail, Zen) |

## 6. Conclusión

No se han encontrado vulnerabilidades críticas explotables desde Internet con
la configuración actual (NAT solo expone 80/443, con HTTPS y CSP). Las mejoras
propuestas son de **endurecimiento** (defensa en profundidad) y de **privacidad**
(perfiles). Con las acciones de prioridad Alta y Media el nivel de seguridad
sería alto.
