-- Listas de espera para eventos con aforo (capacity) completo.
alter table public.events add column if not exists capacity int;

create table if not exists public.event_waitlist (
  id bigserial primary key,
  event_id bigint not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  notified boolean not null default false,
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create index if not exists event_waitlist_event_idx
  on public.event_waitlist (event_id, created_at);

alter table public.event_waitlist enable row level security;

-- Lectura pública (como reserves); insert del propio usuario; borrado propio/admin.
drop policy if exists event_waitlist_select on public.event_waitlist;
create policy event_waitlist_select on public.event_waitlist
  for select using (true);

drop policy if exists event_waitlist_insert on public.event_waitlist;
create policy event_waitlist_insert on public.event_waitlist
  for insert with check (auth.uid() = user_id);

drop policy if exists event_waitlist_delete on public.event_waitlist;
create policy event_waitlist_delete on public.event_waitlist
  for delete using (auth.uid() = user_id or public.is_admin());
