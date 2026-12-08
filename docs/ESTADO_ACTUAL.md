# Estado actual y traspaso (handoff)

Resumen del proyecto y de lo hecho hasta hoy (**2026-12-06**), para tener toda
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
| Bot de incidencias | `media-service/alerts.mjs` (sin systemd propio; va en el timer de avisos) | https://t.me/VillaDeCiriaOpsBot |
| Asistente IA | systemd `chat-api` (`127.0.0.1:8099`) | https://villadeciria.com/api/chat |
| GastosControl | `/var/www/gastoscontrol` + `gastocontrol-ocr` (`:8010`) | https://gastocontrol.villadeciria.com |
| OpenWA (WhatsApp) | Docker `openwa` (`127.0.0.1:2785`) | — |
| n8n / Qdrant | Docker | — |

Desplegar: `./deploy/publish.sh` (solo web) o `./deploy/prod.sh` (web + vhosts +
media-service + notify + bot). La IA: `./deploy/publish-ai.sh`.

## 3. Funcionalidades (resumen)

- **Web**: portada (tiempo, AppKedamos, destacados, información, «El pueblo en
  un vistazo» y «Qué hacer en Ciria»), **Galería** (`/galeria`), **Mapa**
  (`/mapa`), calendario, comunidad, archivos históricos, lotería, ayuda,
  sugerencias y legal. El chat y «Vecinos por el mundo» están retirados.
- **AppKedamos**: crear eventos/quedadas, apuntarse, reservas, lotería y perfil;
  eventos informativos vs con inscripción; `.ics`; push.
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
- **Vigilancia**: avisos por el **bot de incidencias (@VillaDeCiriaOpsBot)**
  de web, servicios HTTP/systemd, sesión de OpenWA, fallos de
  publicación/correo/copia; heartbeat externo (healthchecks.io, ya configurado;
  UptimeRobot pendiente).
- **SEO**: `robots.txt`, `sitemap.xml`, Open Graph/Twitter, JSON-LD (WebSite y
  Event), canonical por ruta.
- **Moderación**: reportes + moderación IA de imágenes.

## 4. Configuración (`.env`, sin secretos)

- `media-service/.env` (gitignored): Supabase (`SUPABASE_URL`,
  `SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`), R2 (`R2_*`, incl. `R2_PUBLIC_DEV_URL` para el respaldo de lectura), correo
  (`MAIL_USER`, `MAIL_PSSWD`), IA (`VISION_API_KEY`), Facebook/Instagram
  (`FB_PAGE_ID`, `FB_PAGE_TOKEN`, `IG_USER_ID`), YouTube (`GOOGLE_*`),
  WhatsApp/OpenWA (`OPENWA_*`, `WHATSAPP_GROUP_ID`, `WHATSAPP_MEDIA_CHAT_IDS`),
  Turnstile (`TURNSTILE_SECRET_KEY`), Telegram (`TELEGRAM_BOT_TOKEN`,
  `TELEGRAM_CHAT_ID`, `TELEGRAM_BOT_PASSPHRASE`), Telegram (incidencias):
  `ALERT_TELEGRAM_BOT_TOKEN` (configurado), `ALERT_TELEGRAM_CHAT_ID` (vacío →
  usa `TELEGRAM_CHAT_ID`), `WA_ALERT_REMINDER_HOURS` (=12), `HEALTHCHECK_URL`,
  `DATABASE_URL`, `PGPASSWORD`.
- `assistant/.env` (gitignored): `LLM_API_URL`/`LLM_API_KEY`/`LLM_MODEL`,
  `CHAT_HOST`/`CHAT_PORT`, `TURNSTILE_SECRET_KEY`, `SUPABASE_*`.
- Migraciones aplicadas: `0020`–`0061` (última: `0061_quiz_leaderboard_aggregate`).

## 5. Monitorización

- **Portada**: consejos de «¿Qué puedo hacer?» actualizados en `home_tips`
  (sin referencias a «Vecinos por el mundo», retirado).
- **UptimeRobot** (externo): monitor **activo** a
  `https://villadeciria.com/api/media/health`, comprobaciones cada 5 min
  (verificadas en `/var/log/apache2/villadeciria.com-access.log`).
- **healthchecks.io** (dead man's switch): ya configurado
  (`HEALTHCHECK_URL` en `.env`); el timer hace ping cada 2 min y la check tiene
  asignado el canal de **Email** para avisar por correo.
- **R2**: si la API S3 queda bloqueada, las imágenes se siguen sirviendo
  desde el bucket público `r2.dev` (`R2_PUBLIC_DEV_URL`); las subidas requieren
  la API y pueden fallar durante el bloqueo.
- **Bot de incidencias (@VillaDeCiriaOpsBot)**: `notify-events.mjs` + `alerts.mjs`
  avisan de la web, servicios HTTP (media/chat/n8n/OpenWA) y unidades systemd
  (media, telegram, chat-api, apache2), la sesión de OpenWA (recordatorio cada
  12 h y aviso de reconexión), publicaciones, correos encolados y copias
  fallidas. Token configurado en `ALERT_TELEGRAM_BOT_TOKEN`; con
  `ALERT_TELEGRAM_CHAT_ID` vacío se usa `TELEGRAM_CHAT_ID` como chat, **no** el
  bot de operaciones. Prueba desde `/admin/estado` (`POST /api/media/alert-test`).
- Guía: `docs/MONITORIZACION.md`.

## 6. Bot de operaciones (Telegram)

Manual completo en `docs/BOT_TELEGRAM.md`. Solo responde al `chat_id` del
propietario; `/ayuda` equivale a `/start` y `/help`. Los comandos sensibles se
desbloquean con `/clave <frase>` durante 20 minutos.

- Información: `/ayuda`, `/estado`, `/logs <servicio> [n]`, `/git`,
  `/pregunta <texto>`.
- Acciones: `/tests`, `/build`, `/backup` 🔒, `/pull` 🔒, `/deploy` 🔒,
  `/prod` — (solo muestra las instrucciones de `./deploy/prod.sh`; no ejecuta
  nada), `/reindex` 🔒
  (reindexar el asistente), `/reiniciar <servicio>` 🔒.
- Peticiones: `/solicitar <texto>`.

## 7. SEO / buscadores

- Verificación de Google Search Console: archivo
  `public/google7dd94fc04937f71a.html` (método «Archivo HTML»). **Pendiente**:
  pulsar «Verificar» y enviar el sitemap.
- Bing: importar desde Search Console (pendiente).

## 7.bis. Actualizaciones 2026-11-25 a 2026-12-06

- **Galería y Mapa** pasan a páginas propias (`/galeria`, `/mapa`); la portada
  enlaza a ellas.
- **Menú móvil**: Inicio, Galería, Eventos, Calendario, Archivos históricos,
  Enlaces de interés y Ayuda; «Más opciones» incluye Información, Qué hacer,
  Comunidad, Lotería, Índice histórico y redes sociales.
- **Portada**: nuevo orden y botones «Explorar Ahora» / «Galería Multimedia»;
  el visor de galería recorre solo la subcategoría abierta.
- **Usuarios (panel)**: contador, filtros, ordenación y lista plegable.
- **Lectura en voz alta**: botones Escuchar con pausa/continuación en archivos
  históricos, información, refrán y «¿Sabías que…?».
- **Ortografía**: revisadas tildes y diéresis de los textos de la web.
- **Estabilidad**: recuperación automática ante chunks antiguos y pantalla de
  error con recarga.
- **Ayuda**: manual y capturas actualizadas a la interfaz actual.
- **Archivos históricos**: corregida la nota de documento incompleto del Catastro de Ensenada; se eliminó la referencia a preguntas 34.ª-40.ª que ya no corresponde.
- **Gastronomía**: actualizada la información de hostelería; Las Ventas están cerradas tras el incendio, el bar-estanco cerró por jubilación y el bar actual es La Plaza, bajo el Ayuntamiento.

## 7.ter. Actualización 2026-12-06

- **Bot de incidencias**: @VillaDeCiriaOpsBot avisa de la web, servicios HTTP y
  systemd, publicaciones, correos y copias fallidas; el bot de operaciones queda
  solo para comandos. Panel `/admin/estado` con prueba de ambos bots.
- **OpenWA**: vigilancia de la sesión (aviso al perder `READY`, recordatorio cada
  12 h y aviso de reconexión), porque sin sesión fallan los envíos y la recepción
  por WhatsApp.
- **Gestión de Archivos**: las fotos se abren en grande con zoom antes de
  publicarlas o rechazarlas.
- **Estado de los avisos**: `.alert-state.json` y `.wa-session-state` ignorados
  por Git.

## 8. Pendiente (depende del usuario / paneles externos)

- **Search Console**: verificar + enviar `sitemap.xml`; Bing.
- **UptimeRobot**: ✅ monitor activo (sin acciones pendientes).
- **healthchecks.io**: ping cada 2 min e integración de **Email** asignada
  (`HEALTHCHECKS_API_KEY` + `link-healthchecks-email.mjs`).
- **Rotar credenciales**: **aparcado hasta nuevo aviso** (ver `docs/DESPLIEGUE.md`).
- Mejoras opcionales: feed de Instagram en la web (Fase 4 de
  [`REDES_SOCIALES.md`](REDES_SOCIALES.md)).

## 9. Lo hecho (2026-10-18/20)

- **Ayuda**: manual reordenado según el uso real de la web, con **varias
  capturas por apartado** actualizadas (2026-11-25) y servidas desde R2
  (`uploads/ayuda/`). Incluye Guía y Novedades con buscador.
- **Panel**:
  - «Actividades» → **«Tipos de Actividades»**, con **icono** por tipo
    (`activities.icon`, visible también en los eventos).
  - **Usuarios**: contador total, lista plegable, búsqueda y filtros por rol y
    ciudad, ordenación por nombre/correo/ciudad/rol y edición al desplegar.
  - **Iconos**: catálogo compartido ampliado a ~109 (`SITE_ICONS`,
    `AUTOMATION_ICONS`), corregidos dos que no se dibujaban y **selector
    plegable** por defecto en eventos, tipos de actividad, notas, grupos y
    automatizaciones. Las automatizaciones pueden llevar icono propio.
- **Comunidad**: cada grupo se puede **mostrar u ocultar** en la página pública
  (`community_links.visible`); la **URL de invitación es opcional** y los grupos
  sin enlace se muestran sin botón de unirse.
- **Gestión de Archivos**: selector de **varios grupos** para recibir fotos y
  vídeos (`receive_media`); se muestran **todos** los grupos de Configuración de
  Grupos y se avisa cuando falta el **id de WhatsApp**. El id se puede elegir de
  la lista de grupos de la cuenta. Las fotos se pueden **abrir en grande** con
  zoom (botones +/−, rueda o pellizco, arrastre), flechas para recorrerlas y
  cierre con X o Escape, para revisarlas antes de publicarlas o rechazarlas.
- **WhatsApp**: desde «Últimos mensajes» se puede **reenviar** a uno o varios
  grupos (texto y, si se capturó, foto/vídeo), **borrar** un mensaje y **limpiar
  la lista** completa. Los reenvíos se guardan como mensajes salientes.
- **Adjuntos**: tanto el envío de **WhatsApp** (texto + imágenes, vídeos, audio
  o documentos) como los **emails** a suscriptores admiten archivos adjuntos
  (email: máx. 5 archivos y 15 MB en total).
- **Migraciones**: `0044_activity_automation_icons.sql` y
  `0045_community_links_visible.sql` aplicadas.
- **Reindexado asíncrono**: `POST /reindex-knowledge` responde `202` y lanza la
  ingesta en segundo plano (timeout `REINDEX_TIMEOUT_MINUTES` = 45 min); el panel consulta
  `GET /reindex-knowledge/status` cada 3 s y muestra el progreso. La colección
  solo se recrea cuando los embeddings están listos y hay un lock para evitar
  dos ingestas simultáneas (causa del timeout y del Qdrant vacío).
- **Bot de Telegram**: `/deploy` publica la web con el wrapper root-owned
  `/usr/local/sbin/villadeciria-publish` (regla `deploy/sudoers-villadeciria-deploy`).
  `/prod` solo muestra las instrucciones del despliegue completo manual; los
  cambios de Apache/systemd no se ejecutan desde Telegram.
- **Galería**: botón en el detalle del evento para copiar sus fotos a «Eventos
  realizados» (migración `0046`; idempotente y sin encolar aviso de WhatsApp).
- Documentación, `AGENTS.md` y **Novedades** actualizados.

## 10. Lo hecho (2026-10-16)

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
- **Chat de la comunidad**: función **retirada** de la web (las tablas se conservan).
- **Encuestas**: gestión (crear/borrar) desde el panel; se votan en la portada
  (modal); se eliminó la página `/encuestas`. «Inicio» fuera del menú.

## 11. Lo hecho en la sesión anterior (2026-10-15)

- Rediseño del **calendario de redes**: lista plegable, publicar programado,
  publicar en **WhatsApp** con **grupo** y **imagen**.
- **Carteles**: extrae título + precio; nombre `Título / Acto`.
- **Botón «Volver»** unificado (sección superior o home).
- **Portada**: botón AppKedamos fuera del hero; cajas **cuadradas**; «Imagen del día» abre el visor (compartir/reportar);
  corregido el salto de scroll al cargar.
- **Menú de usuario**: «Panel de control» primero.
- **Ayuda**: manual paso a paso en apartados plegables con capturas reales de la
  web (categoría «Ayuda» en R2); explicación al pasar el ratón y **Novedades**
  curadas.
- **Automatizaciones**: texto por visión, respeta config, registra `last_run`.
- **Vigilancia** (bot de incidencias + healthchecks) y **SEO** (OG, sitemap,
  JSON-LD).
- **Copias de seguridad**: restauración probada en un Postgres desechable.
- **Bot de operaciones** por Telegram.
- Documentos: `docs/BOT_TELEGRAM.md`, `docs/MONITORIZACION.md`,
  `docs/ESTADO_ACTUAL.md`; `UBICACION.md` en cada repo.
