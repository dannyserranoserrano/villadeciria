# API y capa de datos

El frontend habla con **Supabase** (REST/PostgREST vía `@supabase/supabase-js`)
y con los **servicios** del servidor a través de `/api/*` (Apache → localhost).

## Capa de datos del frontend

### `src/lib/api.js` — AppKedamos
| Función | Tabla |
|---|---|
| `listActivities`, `createActivity`, `updateActivity`, `deleteActivity` | `activities` |
| `listEvents({onlyUpcoming})`, `getEvent`, `createEvent`, `updateEvent`, `deleteEvent` | `events` |
| `listReservesForEvent`, `listMyReserves`, `createReserve`, `deleteReserve`, `updateReserveGuests` | `reserves` |
| `listEventWaitlist`, `joinEventWaitlist`, `leaveEventWaitlist` | `event_waitlist` |
| `listProfiles`, `updateProfile` | `profiles` |

### `src/lib/siteApi.js` — sitio
| Función | Tabla |
|---|---|
| `getPlaces`, `getInfo`, `getActivities`, `getFestivities`, `getVideos`, `getLegal` | `site_*` |
| `getGallery`, `addGalleryImage`, `deleteGalleryImage`, `updateGalleryImage` | `site_gallery` |
| `getGalleryCategories`, `addGalleryCategory`, `updateGalleryCategory`, `deleteGalleryCategory` | `site_gallery_categories` |
| `getSubcategories`, `addSubcategory`, `updateSubcategory`, `deleteSubcategory` | `site_gallery_subcategories` |
| `getEventImages`, `addEventImage`, `deleteEventImage`, `getEventsWithImages` | `event_images` |
| `getCommunityLinks`, `addCommunityLink`, `updateCommunityLink`, `deleteCommunityLink` | `community_links` |
| `getMySubscription`, `setSubscription` | `newsletter_subscriptions` |
| `reportContent`, `getReports`, `resolveReport`, `deleteReport`, `deleteImagesByUrl` | `content_reports` |
| `getStats` | contadores (events/gallery/profiles) |
| `getGalleryLikes`, `hasGalleryLike`, `toggleGalleryLike` | `gallery_likes` |
| Vídeos, métodos de pago, lotería, push, moderación, quiz, encuestas, `getHomeTips`, `queueEmail`, `getChatLogs`/`logChatQuestion`, `getNotifyStats` | resto de tablas `site_*` y auxiliares (ver código) |

### `src/lib/media.js` — servicio de medios
- `uploadImageDirect(file, folder)` → firma + **subida directa a R2** + registro (galería; recomendado).
- `uploadEventImageDirect(file, eventId)` → firma + **subida directa a R2** + registro (recomendado).
- `deleteEventImageObject(url)` / `deleteR2Object(url)` → borran el objeto de R2.
- `sendNotice(subject, message, files)` → `POST /api/media/notify` (admin;
  multipart si hay adjuntos).
- `sendSuggestion({ name, email, message })` → `POST /api/media/suggest` (buzón, público).
- `deleteAccount()` → `POST /api/media/delete-account`.
- `notifyPasswordChanged()` → `POST /api/media/password-changed` (aviso por correo).
- **WhatsApp**: `getWhatsappStatus()`, `getWhatsappGroups()`,
  `getWhatsappMessages(limit)`, `sendWhatsappMessage(text, chatId)`,
  `composeWhatsappMessage(points)`, `setupWhatsappWebhook()`,
  `forwardWhatsappMessage(id, chatIds)`, `deleteWhatsappMessage(id)`,
  `clearWhatsappMessages()`, `sendWhatsappFiles(text, chatId, files)` →
  endpoints `/api/media/wa-*` (admin).
- **Fotos del grupo / redes**: `getWhatsappMedia(status)`,
  `approveWhatsappMedia(id, category, group_title)`, `rejectWhatsappMedia(id)`,
  `generateSocialCaption(title, description)`. Compartir en redes: componente
  `ShareButtons` (WhatsApp/Facebook/Instagram/copiar).
- **Publicaciones en redes**: `getSocialPosts(status)`, `createSocialPost(data)`,
  `updateSocialPost(data)`, `publishSocialPost(id)`, `deleteSocialPost(id)`.
- **Informe de redes**: `getSocialReport()`, `sendSocialReport()`.
- **Usuarios (propietario)**: `adminListUsers()`, `adminUpdateUser(data)`,
  `adminResetUserPassword(email)`, `adminSetUserNotifications(id, enabled)`.
- **Carteles (OCR)**: `analyzePoster(file)` → actos detectados por IA.
- **Estado / Telegram**: `getSystemStatus()`, `telegramTest()` (bot de
  operaciones) y `alertTest()` (bot de incidencias).
- **Media (misc)**: `promoteEventImages`, `sendTestNotice`, `reindexAssistant`/
  `getReindexStatus`, `getPoster`/`uploadPoster`/`deletePoster`,
  `uploadWhatsappMediaToYouTube`, `deleteWhatsappMedia`, y automatizaciones
  (`getAutomations`, `updateAutomation`, `createAutomation`, `deleteAutomation`,
  `runAutomation`, `getAutomationRuns`).

## Endpoints de los servicios (vía Apache)

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/media/upload` | admin (JWT) | Sube imagen (→WebP→R2) |
| POST | `/api/media/sign-upload` | admin (JWT) | URL firmada para subir imagen de **galería** directo a R2 |
| POST | `/api/media/register-upload` | admin (JWT) | Tras la subida directa: convierte a WebP y mueve el objeto |
| POST | `/api/media/upload-event` | sesión (JWT) | Imagen de evento (→WebP→R2) y crea la fila en `event_images` |
| POST | `/api/media/sign-upload-event` | sesión (JWT) | URL firmada para subir **directo a R2** (sin pasar por el servidor) |
| POST | `/api/media/register-event-image` | sesión (JWT) | Tras la subida directa: convierte a WebP, mueve el objeto y crea la fila |
| POST | `/api/media/event-gallery` | sesión (JWT), creador o admin | Copia las fotos del evento a la galería «Eventos realizados» (subcategoría = nombre del evento) sin duplicarlas |
| POST | `/api/media/delete-event-image` | sesión (JWT) | Borra una imagen de evento de R2 (creador/admin) |
| POST | `/api/media/notify` | admin (JWT) | Envía correo a suscriptores |
| POST | `/api/media/suggest` | público | Buzón de sugerencias → correo al pueblo (rate limit + anti-bot) |
| GET | `/api/media/list` | admin (JWT) | Lista objetos de R2 |
| DELETE | `/api/media/object` | admin (JWT) | Borra objeto de R2 |
| GET | `/api/media/health` | público | Estado del servicio |
| POST | `/api/media/password-changed` | sesión (JWT) | Aviso por correo al cambiar la contraseña |
| GET | `/api/media/admin-users` | propietario | Lista usuarios con su correo y estado de avisos |
| POST | `/api/media/admin-user-update` | propietario | Edita datos/rol de un usuario |
| POST | `/api/media/admin-user-reset` | propietario | Envía enlace de restablecimiento de contraseña |
| POST | `/api/media/admin-user-notifications` | propietario | Activa/desactiva los avisos de un usuario |
| POST | `/api/media/ocr-poster` | admin (JWT) | Analiza un cartel con IA y extrae los actos |
| GET | `/api/media/system-status` | admin (JWT) | Estado de servicios, WhatsApp, tokens y automatizaciones |
| POST | `/api/media/telegram-test` | admin (JWT) | Envía un mensaje de prueba al bot de operaciones |
| POST | `/api/media/notify-test` | admin (JWT) | Prueba de aviso por correo |
| POST | `/api/media/delete-account` | sesión (JWT) | Borra la propia cuenta |
| GET/POST | `/api/media/poster` | público / admin | Cartel de la portada |
| POST | `/api/media/poster-delete` | admin (JWT) | Quita el cartel |
| POST | `/api/media/wa-media-delete` | admin (JWT) | Borra un archivo de la bandeja |
| POST | `/api/media/wa-media-youtube` | admin (JWT) | Sube un vídeo de la bandeja a YouTube |
| POST | `/api/media/alert-test` | admin (JWT) | Envía un mensaje de prueba al bot de incidencias |
| GET | `/api/media/wa-status` | admin (JWT) | Estado de la sesión de WhatsApp (OpenWA) |
| GET | `/api/media/wa-groups` | admin (JWT) | Grupos de la cuenta de WhatsApp |
| GET | `/api/media/wa-messages` | admin (JWT) | Últimos mensajes del grupo guardados |
| GET | `/api/media/wa-media` | admin (JWT) | Fotos/vídeos del grupo (bandeja) |
| POST | `/api/media/wa-media-approve` | admin (JWT) | Publica una foto del grupo en la galería |
| POST | `/api/media/wa-media-reject` | admin (JWT) | Rechaza una foto del grupo |
| POST | `/api/media/social-caption` | admin (JWT) | Genera un texto para redes con IA |
| GET | `/api/media/social-posts` | admin (JWT) | Publicaciones del calendario de redes |
| POST | `/api/media/social-posts` | admin (JWT) | Crea una publicación |
| POST | `/api/media/social-posts-update` | admin (JWT) | Actualiza una publicación |
| POST | `/api/media/social-posts-publish` | admin (JWT) | Publica (Facebook/Instagram real; resto, marca) |
| POST | `/api/media/social-posts-delete` | admin (JWT) | Borra una publicación |
| GET | `/api/media/social-report` | admin (JWT) | Informe de métricas de redes |
| POST | `/api/media/social-report-send` | admin (JWT) | Envía el informe por correo |
| GET | `/api/media/automations` | admin (JWT) | Lista las automatizaciones y su estado |
| POST | `/api/media/automations-update` | admin (JWT) | Activa/desactiva o cambia el horario |
| POST | `/api/media/automations-create` | admin (JWT) | Crea una automatización personalizada |
| POST | `/api/media/automations-delete` | admin (JWT) | Borra una automatización personalizada |
| POST | `/api/media/automations-run` | admin (JWT) | Ejecuta una automatización ahora (prueba) y la registra |
| GET | `/api/media/automations-runs` | admin (JWT) | Historial de ejecuciones (opcional `?key=`) |
| POST | `/api/media/wa-send` | admin (JWT) | Envía un texto a un grupo (o al configurado) |
| POST | `/api/media/wa-send-file` | admin (JWT) | Envía adjuntos (imagen, vídeo, audio o documento) a un grupo |
| POST | `/api/media/wa-forward` | admin (JWT) | Reenvía un mensaje guardado a uno o varios grupos (texto/foto/vídeo) |
| POST | `/api/media/wa-message-delete` | admin (JWT) | Borra un mensaje de la lista |
| POST | `/api/media/wa-messages-clear` | admin (JWT) | Vacía toda la lista de mensajes guardados |
| POST | `/api/media/wa-compose` | admin (JWT) | Redacta un mensaje con IA desde unos puntos |
| POST | `/api/media/wa-setup` | admin (JWT) | Registra el webhook de recepción en OpenWA |
| POST | `/api/media/wa-webhook` | firma HMAC | Recepción de mensajes del grupo (OpenWA) |
| POST | `/api/media/chat-n8n` | captcha o sesión | Respaldo del asistente (n8n) vía media-service |
| POST | `/api/chat` | público (captcha si sin sesión) | Asistente IA (Python, principal) |
| GET | `/api/media/og/evento/:id` | público | HTML con Open Graph del evento (para bots/redes) |
| POST | `/api/media/reindex-knowledge` | propietario | Inicia la reindexación de la base del asistente (Qdrant) en segundo plano; responde `202` (`mode=append` para no reconstruir) |
| GET | `/api/media/reindex-knowledge/status` | propietario | Estado de la reindexación: `{running, ok, startedAt, finishedAt, output}` |

Auth del media-service: **JWT de Supabase** verificado con **JWKS** +
`requireAuth` (sesión), `requireAdmin` (JWT + `role>=1`) y `requireOwner`
(`role=2`) para `/admin-user*`, `/reindex-knowledge` y `/system-status`; varias
rutas aplican `rateLimit` por ruta.

## Autenticación

- Supabase Auth. Sesión en el cliente (`supabase-js`). El token va en la cookie
  del propio Supabase o en localStorage (según config); para llamar al
  media-service se envía `Authorization: Bearer <access_token>`.
- Roles: `profiles.role` (0 usuario, 1 administrador, 2 propietario;
  `is_admin()` = `role>=1`, `is_owner()` = `role=2`).

## Convenciones

- Todas las llamadas a Supabase usan el cliente parametrizado (sin SQL crudo).
- RLS decide el acceso; el frontend nunca usa la clave secreta.
- Los secretos (R2, Gmail, Supabase secret) solo viven en `media-service/.env`
  (servidor).
