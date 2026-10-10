-- ============================================================
-- Notificaciones push (PWA)
-- ============================================================
create table if not exists public.push_subscriptions (
  id            serial primary key,
  user_id       uuid not null references public.profiles(id) on delete cascade,
  subscription  jsonb not null,
  created_at    timestamptz not null default now(),
  unique (user_id)
);

alter table public.push_subscriptions enable row level security;

drop policy if exists push_own on public.push_subscriptions;
create policy push_own on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
