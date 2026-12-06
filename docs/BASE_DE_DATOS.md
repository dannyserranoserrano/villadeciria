# Base de datos

PostgreSQL en **Supabase**. **RLS activado en todas las tablas.** El esquema se
versiona como **migraciones** en `supabase/migrations/*.sql` (ver "Migraciones"
más abajo).

## Tablas del sitio (`site_*`)

| Tabla | Columnas principales | Notas |
|---|---|---|
| `site_places` | id, name, description, icon, tags[], coords, image, service_contact, featured, position | Puntos de interés |
| `site_info` | key, title, image, description | historia/arquitectura/gastronomía |
| `site_activities` | id, name, description, type, difficulty, season, image, position, `notified` | Rutas/actividades turísticas |
| `site_festivities` | id, name, description, place, date, type, image, position | Festividades |
| `site_legal` | key, title, description | Textos legales |
| `site_videos` | id, youtube_id, title, position | Vídeos (YouTube) |
| `site_gallery` | id, category, group_title, image, position | Imágenes (group_title = subcategoría) |
| `site_gallery_categories` | key, title, description, cover_image, position, `is_public`, `visible`, `notified` | Categorías de galería |
| `site_gallery_subcategories` | id, category, title, cover_image, position | Subcategorías |
| `community_links` | id, name, description, url, icon, position, `chat_id`, `receive_media`, `visible` | Grupos (WhatsApp) |
| `newsletter_subscriptions` | user_id, email, enabled, event_notices, new_activities, new_gallery, reminders | Preferencias de avisos |
| `content_reports` | id, image, reason, kind, content_id, reporter, created_at, resolved | Reportes de moderación |

## Tablas de la app

| Tabla | Columnas principales | Notas |
|---|---|---|
| `profiles` | id (=auth.users), name, surname, city, role (**0/1/2**; 2 = propietario no degradable) | Se crea por trigger al registrarse |
| `activities` | id, name, pay ('Gratis'/'Pago'), icon | Catálogo de tipos de actividad |
| `events` | id, activity_id, name, description, price, user_create_id, date_activity, `signup_deadline`, `icon`, `notified`, `reminded`, `whatsapp_reminded`, `signup_enabled`, `capacity`, `payment_method_id`, `payment_details`, `payment_link`, `contact_email`, `inscritos_summary_sent` | Eventos |
| `reserves` | id, event_id, user_id, created_at, `guests` (jsonb; acompañantes), UNIQUE(event_id,user_id) | Inscripciones |
| `event_waitlist` | id, event_id, user_id, notified, created_at, UNIQUE(event_id,user_id) | Lista de espera (eventos con aforo lleno) |
| `event_images` | id, event_id, image, user_id, created_at | Imágenes de eventos |
| `payment_methods` | id, name, type, active, position | Tipos de pago (catálogo del panel) |
| `lottery_offers` | id, user_id, title, `number`, description, price, deadline, `payment_method_id`, `payment_details`, `payment_link`, `contact_email`, active | Ofertas de lotería |
| `lottery_entries` | id, offer_id, user_id, name, reference, quantity, amount, payment_method_id, paid, `notified`, `buyer_email`, notes | Apuntes de lotería |
| `lottery_removals` | id, `offer_id`, offer_title, buyer_user_id, buyer_email, buyer_name, quantity, amount, reason, sent, created_at | Retiradas pendientes de avisar |
| `email_queue` | id, to_email, subject, html, sent, created_at | Cola de correos de confirmación |
| `push_subscriptions` | id, user_id (UNIQUE), subscription (jsonb), created_at | Suscripciones push (PWA) |
| `messages` | id, user_id, content, `edited_at`, created_at | Chat de la comunidad (tabla heredada; sin ruta activa) |
| `polls` | id, question, options (jsonb), active, `ends_at`, created_by, created_at | Encuestas |
| `poll_votes` | id, poll_id, user_id, option_index, UNIQUE(poll_id,user_id) | Votos de encuestas |
| `quiz_scores` | id, user_id, score, total, level, created_at | Puntuaciones del quiz y clasificación |
| `gallery_likes` | id, user_id, image_id, created_at | «Me gusta» de las fotos de la galería |
| `world_neighbors` | id, user_id, name, city, country, message, created_at | Vecinos por el mundo (tabla heredada; sin ruta activa) |
| `chat_logs` | id, question, created_at | Preguntas al asistente (anónimo puede insertar; solo admin lee) |
| `moderation_flags` | id, image, reason, resolved, created_at | Avisos de moderación con IA de visión |
| `whatsapp_messages` | id, wa_message_id (UNIQUE), session_id, chat_id, chat_name, is_group, author, author_name, body, media_type, direction, created_at | Mensajes del grupo de WhatsApp (OpenWA) |
| `whatsapp_media` | id, wa_message_id (UNIQUE), chat_id, author, author_name, media_type, mimetype, r2_key, media_url, caption, status, approved_by, approved_at, gallery_id, youtube_id, created_at | Fotos/vídeos del grupo para la bandeja de aprobación |
| `social_posts` | id, network, body, image_url, `image_urls` (text[]), `target`, source_type, source_id, status, scheduled_at, published_at, external_id, error, created_by, created_at | Calendario de publicaciones en redes |
| `whatsapp_queue` | id, text, sent, created_at | Cola de avisos al grupo (nuevas fotos de galería) |
| `automations` | key, label, description, enabled, hour, day, `days` (smallint[]), `end_at`, minutes, kind, `action_type`, `channels` (text[]), `config` (jsonb), channel, target, content_mode, prompt, text, image_url, icon, schedule, run_at, last_run, updated_at | Configuración y automatizaciones personalizadas (panel) |
| `automation_runs` | id, automation_key, label, channel, target, text, image_url, status, error, manual, created_at | Historial de ejecuciones de automatizaciones |
| `posters` | id, image, title, until_date, created_at | Cartel de la portada (lectura pública) |
| `home_tips` | id, text, icon, position, active, created_at | Consejos de la portada (lectura pública) |

Roles (`profiles.role`): `0` usuario, `1` administrador, `2` propietario
(`villadeciria@gmail.com`). `is_admin()` = `role >= 1`; `is_owner()` = `role = 2`.

## Políticas RLS (resumen)

Además de las tablas listadas: `posters` y `home_tips` (lectura pública, escritura
admin); `gallery_likes`, `quiz_scores`, `payment_methods`, `event_waitlist`,
`email_queue`, lotería (`lottery_offers`/`entries`/`removals`),
`moderation_flags`, `automations` y `automation_runs` (acceso según rol; ver
migraciones).

| Tabla | Lectura | Escritura |
|---|---|---|
| `site_*`, `community_links` | pública | **solo admin** (`is_admin()`) |
| `profiles` | solo autenticados | propio (`auth.uid()=id`) o propietario |
| `activities` | pública | admin |
| `events` | pública | insert: `auth.uid()=user_create_id`; update: creador/admin; delete: admin |
| `reserves` | pública | insert: `auth.uid()=user_id`; **update: propio** (acompañantes); delete: propio/admin |
| `event_images` | pública | insert: creador del evento/admin; delete: admin/creador |
| `newsletter_subscriptions` | propio o admin | propio |
| `push_subscriptions` | propio (`auth.uid()=user_id`) | propio |
| `messages` | autenticados | insert: propio; **update: propio** (editar); delete: propio o admin |
| `polls` | pública | admin |
| `poll_votes` | pública | insert: propio; **update: propio** (cambiar voto); delete: propio o admin |
| `world_neighbors` | pública | insert: propio; update/delete: propio o admin |
| `content_reports` | admin | insert: autenticado; gestión: admin |
| `whatsapp_messages` | admin | escribe el servicio de medios (clave de servicio); lee el admin |
| `whatsapp_media` | admin | escribe el servicio de medios; lee/gestiona el admin |
| `social_posts` | admin | escribe el servicio de medios; lee/gestiona el admin |

`public.is_admin()`: función `SECURITY DEFINER` que comprueba
`profiles.role >= 1` para `auth.uid()` (admin y propietario);
`public.is_owner()` comprueba `role = 2`.

**Privacidad de la lotería:** la lista de apuntes (`lottery_entries`) y el
**estado de pago** solo los ve el **organizador de esa oferta** y cada
**comprador** (sus propios apuntes). Los administradores de la web **ya no** la
ven. El resto solo ve el total de décimos vendidos con
`public.lottery_total(offer_id)` (SECURITY DEFINER). `lottery_removals` (avisos
de retirada) solo la leen los admins; la escribe cualquier autenticado y la
procesa `notify-events.mjs`.

> Las ofertas caducadas **no se borran**: se marcan `active=false` (se cierran),
> para conservar el **historial** de apuntes («Mis loterías»).

## Relaciones

- `activities 1—N events` · `profiles 1—N events` (creador)
- `profiles N—M events` vía `reserves` · `events 1—N event_images`
- `events 1—N reserves` (CASCADE al borrar) · `site_gallery` se agrupa por
  `category` + `group_title`.

## Borrados

- `events.activity_id` es `ON DELETE RESTRICT`: una **actividad en uso** por
  eventos **no se puede borrar** hasta reasignar esos eventos a otra actividad.
- Al **borrar un evento**, un trigger (`move_event_images_to_gallery`) **mueve
  sus `event_images` a `site_gallery`** (categoría `eventos-realizados`,
  subcarpeta = nombre del evento) y **crea la subcategoría** (con portada); los
  objetos de **R2 se conservan** y se gestionan desde el panel de galería.
- `events.user_create_id`, `event_images.user_id`, `lottery_offers.user_id`,
  `lottery_entries.user_id`, `messages.user_id` y `world_neighbors.user_id` son
  `ON DELETE SET NULL`: al **borrar una cuenta**, su contenido se conserva y se
  muestra como **«Usuario eliminado»**.

## Migraciones

El esquema se versiona en `supabase/migrations/*.sql`, **numeradas y aplicadas en
orden**. El registro de lo aplicado vive en `public.schema_migrations`.

- `0000_baseline.sql`: **volcado del esquema completo** (punto de partida).
- Migraciones posteriores: cambios incrementales (`0001_…`, `0002_…`).

Runner propio (`scripts/migrate.mjs`, usa `psql`). La URL con contraseña va en
`DATABASE_URL` y **nunca** se guarda en el repo:

```bash
export DATABASE_URL='postgresql://postgres.<ref>@aws-0-eu-west-2.pooler.supabase.com:5432/postgres?sslmode=require'
export PGPASSWORD='<DB_PASSWORD>'

npm run migrate:status     # ver aplicadas / pendientes
npm run migrate            # aplicar pendientes (up)
# marcar como aplicada sin ejecutar (p. ej. baseline ya existente en prod):
node scripts/migrate.mjs baseline 0000_baseline
```

**Nueva migración:** crea `supabase/migrations/NNNN_descripcion.sql` (siguiente
número) y ejecuta `npm run migrate`. Se aplica dentro de una transacción y se
registra automáticamente.

> **Realtime**: `messages` está en la publicación `supabase_realtime`.

Los antiguos `block_*.sql` / `site_schema.sql` se conservan en `supabase/archive/`
como histórico (el `0000_baseline` los sustituye).

## Imágenes (R2)

- Bucket `villadeciria-web`. En producción las imágenes se sirven desde
  **`https://villadeciria.com/media-img/…`** (Apache → `/image` → R2);
  `https://pub-…r2.dev` queda solo para desarrollo y puede ser bloqueado por
  algunas redes. Si la API S3 (`*.r2.cloudflarestorage.com`) deja de ser
  alcanzable (bloqueos de red), `GET /image/*` sirve el objeto desde el bucket
  público configurado en `R2_PUBLIC_DEV_URL` (`r2.dev`); las URLs de la web no
  cambian. Las **subidas** siguen requiriendo la API S3.
- Rutas: `site/images/...` (contenido), `uploads/<folder>/...` (galería),
  `eventos/<id>/...` (eventos), `antiguas/...` (fotos antiguas).
- Todas las subidas nuevas se convierten a **WebP** (`sharp`).
