-- Privacidad de la lotería y avisos de retirada.
--
-- 1) La lista de apuntes solo la ven el organizador de la oferta, el
--    propietario/administradores y el propio comprador (sus apuntes).
--    El resto solo ve el total de boletos vendidos (función agregada).
-- 2) Correo del comprador para avisarle si el organizador retira su compra.
-- 3) Tabla de retiradas pendientes de avisar (las procesa notify-events.mjs).

alter table public.lottery_entries
  add column if not exists buyer_email text;

drop policy if exists lottery_entries_select on public.lottery_entries;
create policy lottery_entries_select on public.lottery_entries
  for select using (
    public.is_admin()
    or auth.uid() = user_id
    or exists (
      select 1 from public.lottery_offers o
      where o.id = lottery_entries.offer_id and o.user_id = auth.uid()
    )
  );

-- Total de boletos vendidos de una oferta (agregado, sin exponer compradores).
create or replace function public.lottery_total(p_offer_id integer)
returns integer
language sql
security definer
set search_path = public
as $$
  select coalesce(sum(quantity), 0)::integer
  from public.lottery_entries
  where offer_id = p_offer_id;
$$;

grant execute on function public.lottery_total(integer) to authenticated;

create table if not exists public.lottery_removals (
  id bigserial primary key,
  offer_title text,
  buyer_user_id uuid,
  buyer_email text,
  buyer_name text,
  quantity integer,
  amount numeric(10,2),
  reason text not null,
  sent boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.lottery_removals enable row level security;

drop policy if exists lottery_removals_insert on public.lottery_removals;
create policy lottery_removals_insert on public.lottery_removals
  for insert to authenticated with check (true);

drop policy if exists lottery_removals_select on public.lottery_removals;
create policy lottery_removals_select on public.lottery_removals
  for select using (public.is_admin());
