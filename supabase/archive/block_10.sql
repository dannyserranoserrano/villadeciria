-- ============================================================
-- #10 — Moderación: reportes de contenido
-- ============================================================
create table if not exists public.content_reports (
  id          serial primary key,
  image       text not null,
  reason      text,
  kind        text,
  content_id  integer,
  reporter    uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  resolved    boolean not null default false
);

create index if not exists idx_content_reports_resolved on public.content_reports(resolved);

alter table public.content_reports enable row level security;

-- Cualquier usuario autenticado puede reportar
drop policy if exists content_reports_insert on public.content_reports;
create policy content_reports_insert on public.content_reports
  for insert with check (auth.uid() is not null);

-- Solo el admin puede ver/gestionar los reportes
drop policy if exists content_reports_admin on public.content_reports;
create policy content_reports_admin on public.content_reports
  for all using (public.is_admin()) with check (public.is_admin());
