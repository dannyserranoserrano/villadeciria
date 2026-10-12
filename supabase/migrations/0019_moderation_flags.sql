-- Moderación con IA de visión: avisos de imágenes potencialmente sensibles.
create table if not exists public.moderation_flags (
  id bigserial primary key,
  image text not null,
  reason text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.moderation_flags enable row level security;

drop policy if exists moderation_flags_select on public.moderation_flags;
create policy moderation_flags_select on public.moderation_flags
  for select using (public.is_admin());

drop policy if exists moderation_flags_write on public.moderation_flags;
create policy moderation_flags_write on public.moderation_flags
  for all using (public.is_admin()) with check (public.is_admin());
