-- ============================================================
-- Ideas amenas: encuestas y "Vecinos por el mundo"
-- ============================================================

-- ---------- Encuestas ----------
create table if not exists public.polls (
  id          bigint generated always as identity primary key,
  question    text not null,
  options     jsonb not null,           -- ["Opción A", "Opción B", ...]
  active      boolean not null default true,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.poll_votes (
  id            bigint generated always as identity primary key,
  poll_id       bigint not null references public.polls(id) on delete cascade,
  user_id       uuid not null references public.profiles(id) on delete cascade,
  option_index  int not null,
  created_at    timestamptz not null default now(),
  unique (poll_id, user_id)
);

alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;

drop policy if exists polls_select on public.polls;
create policy polls_select on public.polls for select using (true);
drop policy if exists polls_admin on public.polls;
create policy polls_admin on public.polls for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists poll_votes_select on public.poll_votes;
create policy poll_votes_select on public.poll_votes for select using (true);
drop policy if exists poll_votes_insert on public.poll_votes;
create policy poll_votes_insert on public.poll_votes for insert to authenticated
  with check (auth.uid() = user_id);
drop policy if exists poll_votes_delete on public.poll_votes;
create policy poll_votes_delete on public.poll_votes for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- ---------- Vecinos por el mundo ----------
create table if not exists public.world_neighbors (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  name        text not null,
  city        text,
  country     text not null,
  message     text,
  lat         double precision,
  lng         double precision,
  created_at  timestamptz not null default now()
);

alter table public.world_neighbors enable row level security;

drop policy if exists neighbors_select on public.world_neighbors;
create policy neighbors_select on public.world_neighbors for select using (true);
drop policy if exists neighbors_insert on public.world_neighbors;
create policy neighbors_insert on public.world_neighbors for insert to authenticated
  with check (auth.uid() = user_id);
drop policy if exists neighbors_update on public.world_neighbors;
create policy neighbors_update on public.world_neighbors for update to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());
drop policy if exists neighbors_delete on public.world_neighbors;
create policy neighbors_delete on public.world_neighbors for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());
