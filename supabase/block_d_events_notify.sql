-- ============================================================
-- #11 (ampliación) — Avisos automáticos al crear eventos
-- ============================================================
alter table public.events add column if not exists notified boolean not null default false;

create index if not exists idx_events_notified on public.events(notified);
