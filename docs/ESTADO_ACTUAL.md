# Estado actual y traspaso (handoff)

Resumen del proyecto y de lo hecho hasta hoy (**2026-10-16**), para tener toda
la información en un sitio y poder retomarlo sin perder contexto.

## 1. Repositorios

| Repo | Qué es | Carpeta local |
| --- | --- | --- |
| `villadeciria-bot/VilladeciriaWeb` | Web + AppKedamos + `media-service` (Node) + asistente IA (`assistant/`, Python) + migraciones | `~/Documents/github/VilladeciriaWeb` |
| `villadeciria-bot/GastoControl` | App de gastos (Vite + FastAPI OCR) | `~/Documents/github/GastosControl` |

> El asistente IA antes vivía en un repo aparte (`villaDeCiriaPRO`); ya está
> **integrado** en `assistant/` de este mismo repo.

Flujo: 1 cambio = 1 commit (español), actualizar docs + **Novedades**
(`src/apps/web/helpContent.js`), `git push`; el usuario despliega.

## 2. Despliegue (URLs y servicios)

| Qué | Dónde | URL |
| --- | --- | --- |
| Web producción | `/var/www/villadeciria-web` | https://www.villadeciria.com |
| Web test | `/var/www/villadeciria-test` | https://test.villadeciria.com |
| Servicio de medios | systemd `villadeciria-media` (`127.0.0.1:8100`) | https://villadeciria.com/api/media |
| Imágenes | proxy `/media-img` → media-service | https://villadeciria.com/media-img/… |
| Avisos automáticos | systemd `villadeciria-notify.timer` (cada 2 min) | — |
| Bot de operaciones | systemd `villadeciria-telegram` | https://t.me/VillaDeCiriaBot |
| Asistente IA | systemd `chat-api` (`127.0.0.1:8099`) | https://villadeciria.com/api/chat |
| GastosControl | `/var/www/gastoscontrol` + `gastocontrol-ocr` (`:8010`) | https://gastocontrol.villadeciria.com |
| OpenWA (WhatsApp) | Docker `openwa` (`127.0.0.1:2785`) | — |
| n8n / Qdrant | Docker | — |

Desplegar: `./deploy/publish.sh` (solo web) o `./deploy/prod.sh` (web + vhosts +
media-service + notify + bot). La IA: `./deploy/publish-ai.sh`.

## 3. Funcionalidades (resumen)

- **Web**: portada (tiempo, stats, cuenta atrás, calendario, cartel/notas,
  vecinos, chat), galería, mapa, información, servicios cercanos, qué hacer en
  Ciria, calendario, comunidad, encuestas, vecinos, lotería, ayuda, sugerencias,
  legal.
- **AppKedamos**: crear eventos/quedadas, apuntarse, reservas, lotería, chat,
  perfil; eventos informativos vs con inscripción; `.ics`; push.
- **media-service**: subida a R2 (WebP), correo, WhatsApp (OpenWA), redes
  (Facebook/Instagram), OCR de carteles, automatizaciones, backups.
- **Redes**: compartir, publicaciones en redes (con publicar programado y
  WhatsApp con grupo + imagen), auto-publicación diaria (texto por visión),
  informe.
- **Automatizaciones** (`/admin/automatizaciones`): avisos/publicaciones
  automáticas del sistema y personalizadas.
- **Carteles** (dentro de **Portada**, pestaña Carteles): OCR extrae **título**,
  actos (fecha, hora, lugar) y **precio**; el título se antepone al nombre
  (`Título / Acto`).
- **Bot de operaciones por Telegram**: comandos seguros (ver §6).
- **Vigilancia**: avisos por Telegram de servicios caídos, fallos de
  publicación, heartbeat externo (healthchecks.io).
- **SEO**: `robots.txt`, `sitemap.xml`, Open Graph/Twitter, JSON-LD (WebSite y
  Event), canonical por ruta.
- **Moderación**: reportes + moderación IA de imágenes.

## 4. Configuración (`.env`, sin secretos)

- `media-service/.env` (gitignored): Supabase (`SUPABASE_URL`,
  `SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`), R2 (`R2_*`), correo
  (`MAIL_USER`, `MAIL_PSSWD`), IA (`VISION_API_KEY`), Facebook/Instagram
  (`FB_PAGE_ID`, `FB_PAGE_TOKEN`, `IG_USER_ID`), YouTube (`GOOGLE_*`),
  WhatsApp/OpenWA (`OPENWA_*`, `WHATSAPP_GROUP_ID`, `WHATSAPP_MEDIA_CHAT_IDS`),
  Turnstile (`TURNSTILE_SECRET_KEY`), Telegram (`TELEGRAM_BOT_TOKEN`,
  `TELEGRAM_CHAT_ID`, `TELEGRAM_BOT_PASSPHRASE`), `HEALTHCHECK_URL`,
  `DATABASE_URL`, `PGPASSWORD`.
- `assistant/.env` (gitignored): `LLM_API_URL`/`LLM_API_KEY`/`LLM_MODEL`,
  `CHAT_HOST`/`CHAT_PORT`, `TURNSTILE_SECRET_KEY`, `SUPABASE_*`.
- Migraciones aplicadas: `0020`–`0035` (`0035_social_posts_target`).

## 5. Monitorización

- **UptimeRobot** (externo, pendiente de alta): monitor a
  `https://villadeciria.com/api/media/health`.
- **healthchecks.io** (dead man's switch): ya configurado
  (`HEALTHCHECK_URL` en `.env`); el timer hace ping cada 2 min.
- **Avisos propios por Telegram**: `notify-events.mjs` comprueba media, chat,
  n8n y OpenWA y avisa al caer/recuperarse.
- Guía: `docs/MONITORIZACION.md`.

## 6. Bot de operaciones (Telegram)

Manual completo en `docs/BOT_TELEGRAM.md`. Solo responde al `chat_id` del
propietario; los comandos sensibles piden `/clave <frase>`.

- Información: `/ayuda`, `/estado`, `/logs <servicio> [n]`, `/git`,
  `/pregunta <texto>`.
- Acciones: `/tests`, `/build`, `/backup` 🔒, `/pull` 🔒, `/deploy` 🔒,
  `/reiniciar <servicio>` 🔒.
- Peticiones: `/solicitar <texto>`.

## 7. SEO / buscadores

- Verificación de Google Search Console: archivo
  `public/google7dd94fc04937f71a.html` (método «Archivo HTML»). **Pendiente**:
  pulsar «Verificar» y enviar el sitemap.
- Bing: importar desde Search Console (pendiente).

## 8. Pendiente (depende del usuario / paneles externos)

- **Search Console**: verificar + enviar `sitemap.xml`; Bing.
- **UptimeRobot**: crear el monitor.
- **healthchecks.io**: añadir la integración de **Email** para las alertas.
- **Rotar credenciales**: **aparcado hasta nuevo aviso** (ver `docs/DESPLIEGUE.md`).
- Mejoras opcionales: feed de Instagram en la web (Fase 4 de
  [`REDES_SOCIALES.md`](REDES_SOCIALES.md)).

## 9. Lo hecho (2026-10-16)

- **Asistente IA integrado**: su código vive en `assistant/` de este repo (antes
  era el repo `villaDeCiriaPRO`, retirado). Corre desde el repo con systemd
  `chat-api` y se despliega con `./deploy/publish-ai.sh`.
- **Entorno de pruebas renombrado**: `nueva.villadeciria.com` →
  **`test.villadeciria.com`** (vhosts `test-*`, cert y `/var/www/villadeciria-test`).
- **Raíz vieja retirada**: Matomo se movió a `/var/www/matomo` y se eliminó
  `/var/www/villadeciria.com`; asistente de test en `chat-api-test` (`:8199`).
- Documentación y `AGENTS.md` actualizados; repo `villaDeCiriaPRO` archivado.
- **Automatizaciones**: botón **«Ejecutar ahora»**, **historial** de envíos
  (`automation_runs`) y **anti-repetición**; ya no se elige el grupo-comunidad
  (no entregable).
- **SEO**: tarjeta **Open Graph por evento** para bots (WhatsApp/Facebook…).
- **2FA (TOTP)** opcional del propietario (MFA de Supabase).
- **Panel de control** reorganizado por secciones (Contenido, Comunidad,
  Gestión de Usuarios y Eventos, …) con **buscador**; el administrador solo ve
  **Portada, Actividades y Gestión de encuestas**. Carteles se integra en
  **Portada**; Galería, «Gestión de Archivos», Notificaciones, Publicaciones en
  Redes, etc. Mantiene el **historial de automatizaciones**.
- **Lotería**: número obligatorio que se juega; **números con botón «Solicitar»**
  (modal) en el recuadro de la portada; **«Mis loterías»** (actuales + historial);
  la lista de compradores y el estado solo los ve el organizador; ofertas
  caducadas se **cierran** (no se borran) para conservar el historial.
- **Eventos**: al apuntarte puedes añadir **acompañantes** (cuentan para el aforo).
- **Chat**: se pueden **editar** los mensajes propios (además de borrarlos).
- **Encuestas**: gestión (crear/borrar) desde el panel; se votan en la portada
  (modal); se eliminó la página `/encuestas`. «Inicio» fuera del menú.

## 10. Lo hecho en la sesión anterior (2026-10-15)

- Rediseño del **calendario de redes**: lista plegable, publicar programado,
  publicar en **WhatsApp** con **grupo** y **imagen**.
- **Carteles**: extrae título + precio; nombre `Título / Acto`.
- **Botón «Volver»** unificado (sección superior o home).
- **Portada**: botón AppKedamos fuera del hero; chat con scroll propio;
  cajas **cuadradas**; «Imagen del día» abre el visor (compartir/reportar);
  corregido el salto de scroll al cargar.
- **Menú de usuario**: «Panel de control» primero.
- **Ayuda**: manual paso a paso en apartados plegables con capturas reales de la
  web (categoría «Ayuda» en R2); explicación al pasar el ratón y **Novedades**
  curadas.
- **Automatizaciones**: texto por visión, respeta config, registra `last_run`.
- **Vigilancia** (Telegram + healthchecks) y **SEO** (OG, sitemap, JSON-LD).
- **Copias de seguridad**: restauración probada en un Postgres desechable.
- **Bot de operaciones** por Telegram.
- Documentos: `docs/BOT_TELEGRAM.md`, `docs/MONITORIZACION.md`,
  `docs/ESTADO_ACTUAL.md`; `UBICACION.md` en cada repo.
