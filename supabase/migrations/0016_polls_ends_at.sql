-- Fecha de fin de encuestas: a partir de esa fecha se cierra la votación (y se
-- muestran los resultados). Bloqueado también en la base de datos.
alter table public.polls add column if not exists ends_at date;

drop policy if exists poll_votes_insert on public.poll_votes;
create policy poll_votes_insert on public.poll_votes
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.polls p
      where p.id = poll_votes.poll_id
        and (p.ends_at is null or p.ends_at >= current_date)
    )
  );

drop policy if exists poll_votes_update on public.poll_votes;
create policy poll_votes_update on public.poll_votes
  for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.polls p
      where p.id = poll_votes.poll_id
        and (p.ends_at is null or p.ends_at >= current_date)
    )
  );
