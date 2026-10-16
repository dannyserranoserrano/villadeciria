-- La lista de apuntes solo la ve el ORGANIZADOR de esa oferta y cada comprador
-- (sus propios apuntes). Los administradores de la web ya NO la ven; el resto
-- solo ve el total de boletos (función agregada public.lottery_total).
drop policy if exists lottery_entries_select on public.lottery_entries;
create policy lottery_entries_select on public.lottery_entries
  for select using (
    auth.uid() = user_id
    or exists (
      select 1 from public.lottery_offers o
      where o.id = lottery_entries.offer_id and o.user_id = auth.uid()
    )
  );
