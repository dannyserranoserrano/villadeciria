-- ============================================================
-- T4 — Lotería: ofertas y apuntes (participaciones)
-- ============================================================
create table if not exists public.lottery_offers (
  id          serial primary key,
  user_id     uuid references public.profiles(id) on delete set null,
  title       text not null,
  description text,
  price       numeric(10,2) not null default 0,
  deadline    date,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.lottery_entries (
  id                serial primary key,
  offer_id          integer not null references public.lottery_offers(id) on delete cascade,
  user_id           uuid references public.profiles(id) on delete set null,
  name              text not null,
  reference         text,
  quantity          integer not null default 1,
  amount            numeric(10,2),
  payment_method_id integer references public.payment_methods(id) on delete set null,
  paid              boolean not null default false,
  notes             text,
  created_at        timestamptz not null default now()
);

create index if not exists idx_lottery_entries_offer on public.lottery_entries(offer_id);

alter table public.lottery_offers enable row level security;
alter table public.lottery_entries enable row level security;

-- Ofertas
drop policy if exists lottery_offers_select on public.lottery_offers;
create policy lottery_offers_select on public.lottery_offers
  for select using (auth.uid() is not null);

drop policy if exists lottery_offers_insert on public.lottery_offers;
create policy lottery_offers_insert on public.lottery_offers
  for insert with check (auth.uid() = user_id);

drop policy if exists lottery_offers_update on public.lottery_offers;
create policy lottery_offers_update on public.lottery_offers
  for update using (auth.uid() = user_id or public.is_admin());

drop policy if exists lottery_offers_delete on public.lottery_offers;
create policy lottery_offers_delete on public.lottery_offers
  for delete using (auth.uid() = user_id or public.is_admin());

-- Apuntes
drop policy if exists lottery_entries_select on public.lottery_entries;
create policy lottery_entries_select on public.lottery_entries
  for select using (auth.uid() is not null);

drop policy if exists lottery_entries_insert on public.lottery_entries;
create policy lottery_entries_insert on public.lottery_entries
  for insert with check (auth.uid() = user_id);

drop policy if exists lottery_entries_update on public.lottery_entries;
create policy lottery_entries_update on public.lottery_entries
  for update using (
    public.is_admin() or exists (
      select 1 from public.lottery_offers o
      where o.id = offer_id and o.user_id = auth.uid()
    )
  );

drop policy if exists lottery_entries_delete on public.lottery_entries;
create policy lottery_entries_delete on public.lottery_entries
  for delete using (
    auth.uid() = user_id or public.is_admin() or exists (
      select 1 from public.lottery_offers o
      where o.id = offer_id and o.user_id = auth.uid()
    )
  );
