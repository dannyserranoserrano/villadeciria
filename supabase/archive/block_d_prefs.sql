-- ============================================================
-- #11 (preferencias) — Avisos por tipo, seleccionables por usuario
-- ============================================================
alter table public.newsletter_subscriptions
  add column if not exists event_notices   boolean not null default true,
  add column if not exists new_activities  boolean not null default true,
  add column if not exists new_gallery     boolean not null default true,
  add column if not exists reminders       boolean not null default true;

-- Actividades: marcar las existentes como ya notificadas
alter table public.site_activities add column if not exists notified boolean not null default false;
update public.site_activities set notified = true where notified = false;

-- Categorías de galería: marcar las existentes como ya notificadas
alter table public.site_gallery_categories add column if not exists notified boolean not null default false;
update public.site_gallery_categories set notified = true where notified = false;

-- Eventos: recordatorio (día antes)
alter table public.events add column if not exists reminded boolean not null default false;

create index if not exists idx_events_reminded on public.events(reminded);
create index if not exists idx_activities_notified on public.site_activities(notified);
create index if not exists idx_gallerycat_notified on public.site_gallery_categories(notified);
