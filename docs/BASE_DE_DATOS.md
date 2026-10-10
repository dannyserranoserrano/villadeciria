# Base de datos

PostgreSQL en **Supabase**. **RLS activado en todas las tablas.** Los esquemas
están en `supabase/*.sql` y se aplican con `psql` contra el pooler (ver más
abajo).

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
| `site_gallery_categories` | key, title, description, cover_image, position, `notified` | Categorías de galería |
| `site_gallery_subcategories` | id, category, title, cover_image, position | Subcategorías |
| `community_links` | id, name, description, url, icon, position | Grupos (WhatsApp) |
| `newsletter_subscriptions` | user_id, email, enabled, event_notices, new_activities, new_gallery, reminders | Preferencias de avisos |
| `content_reports` | id, image, reason, kind, content_id, reporter, created_at, resolved | Reportes de moderación |

## Tablas de la app

| Tabla | Columnas principales | Notas |
|---|---|---|
| `profiles` | id (=auth.users), name, surname, city, role (0/1) | Se crea por trigger al registrarse |
| `activities` | id, name, pay ('Gratis'/'Pago') | Catálogo de tipos de actividad |
| `events` | id, activity_id, name, description, price, user_create_id, date_activity, `icon`, `notified`, `reminded` | Eventos |
| `reserves` | id, event_id, user_id, created_at, UNIQUE(event_id,user_id) | Inscripciones |
| `event_images` | id, event_id, image, user_id, created_at | Imágenes de eventos |
| `payment_methods` | id, name, type, details, active, position | Métodos de pago |
| `lottery_offers` | id, user_id, title, description, price, deadline, active | Ofertas de lotería |
| `lottery_entries` | id, offer_id, user_id, name, reference, quantity, amount, payment_method_id, paid, notes | Apuntes de lotería |
| `push_subscriptions` | id, user_id (UNIQUE), subscription (jsonb), created_at | Suscripciones push (PWA) |
| `messages` | id, user_id, content, created_at | Chat de la comunidad (Realtime) |
| `polls` | id, question, options (jsonb), active, created_by, created_at | Encuestas |
| `poll_votes` | id, poll_id, user_id, option_index, UNIQUE(poll_id,user_id) | Votos de encuestas |
| `world_neighbors` | id, user_id, name, city, country, message, lat, lng, created_at | Vecinos por el mundo |

Roles (`profiles.role`): `0` usuario, `1` administrador, `2` propietario
(`villadeciria@gmail.com`). `is_admin()` = `role >= 1`; `is_owner()` = `role = 2`.

## Políticas RLS (resumen)

| Tabla | Lectura | Escritura |
|---|---|---|
| `site_*`, `community_links` | pública | **solo admin** (`is_admin()`) |
| `profiles` | solo autenticados | propio (`auth.uid()=id`) o propietario |
| `activities` | pública | admin |
| `events` | pública | insert: `auth.uid()=user_create_id`; update: creador/admin; delete: admin |
| `reserves` | pública | insert: `auth.uid()=user_id`; delete: propio/admin |
| `event_images` | pública | insert: creador del evento/admin; delete: admin/creador |
| `newsletter_subscriptions` | propio o admin | propio |
| `push_subscriptions` | propio (`auth.uid()=user_id`) | propio |
| `messages` | autenticados | insert: propio; delete: propio o admin |
| `polls` | pública | admin |
| `poll_votes` | pública | insert: propio; delete: propio o admin |
| `world_neighbors` | pública | insert: propio; update/delete: propio o admin |
| `content_reports` | admin | insert: autenticado; gestión: admin |

`public.is_admin()`: función `SECURITY DEFINER` que comprueba
`profiles.role = 1` para `auth.uid()`.

## Relaciones

- `activities 1—N events` · `profiles 1—N events` (creador)
- `profiles N—M events` vía `reserves` · `events 1—N event_images`
- `events 1—N reserves` (CASCADE al borrar) · `site_gallery` se agrupa por
  `category` + `group_title`.

## Cómo aplicar los esquemas

```bash
export PGPASSWORD='<DB_PASSWORD>'
psql "postgresql://postgres.<PROJECT_REF>@aws-0-eu-west-2.pooler.supabase.com:5432/postgres?sslmode=require" \
  -f supabase/<archivo>.sql
```

Archivos: `site_schema.sql`, `block_b.sql`, `block_d.sql`, `block_d_events_notify.sql`,
`block_d_prefs.sql`, `block_9.sql`, `block_10.sql`, `block_13.sql`, `block_24.sql`,
`block_12_rename.sql`, `block_roles.sql`, `block_payments.sql`, `block_lottery.sql`,
`block_privacy.sql`, `block_push.sql`, `block_chat.sql`, `block_fun.sql`.

> **Realtime**: `messages` está añadida a la publicación `supabase_realtime`
> (`alter publication supabase_realtime add table public.messages;`).

## Imágenes (R2)

- Bucket público `villadeciria-web` → `https://pub-904123caa401424b885eabfcec0731d6.r2.dev`.
- Rutas: `site/images/...` (contenido), `uploads/<folder>/...` (galería),
  `eventos/<id>/...` (eventos), `antiguas/...` (fotos antiguas).
- Todas las subidas nuevas se convierten a **WebP** (`sharp`).
