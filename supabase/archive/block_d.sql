-- ============================================================
-- Bloque D #11 — Suscripciones a correos informativos
-- ============================================================
create table if not exists public.newsletter_subscriptions (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  email       text not null,
  enabled     boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.newsletter_subscriptions enable row level security;

-- Cada usuario gestiona su propia suscripción
drop policy if exists newsletter_own on public.newsletter_subscriptions;
create policy newsletter_own on public.newsletter_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- El admin puede leerlas (para enviar avisos)
drop policy if exists newsletter_admin_read on public.newsletter_subscriptions;
create policy newsletter_admin_read on public.newsletter_subscriptions
  for select using (public.is_admin());
