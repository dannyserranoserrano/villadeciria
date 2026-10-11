-- Endurece la inserción de avisos de retirada de lotería: solo el organizador
-- de la oferta (o un admin) puede crear el aviso. Se añade offer_id para poder
-- comprobarlo.
alter table public.lottery_removals
  add column if not exists offer_id integer;

drop policy if exists lottery_removals_insert on public.lottery_removals;
create policy lottery_removals_insert on public.lottery_removals
  for insert to authenticated with check (
    public.is_admin()
    or exists (
      select 1 from public.lottery_offers o
      where o.id = lottery_removals.offer_id and o.user_id = auth.uid()
    )
  );
