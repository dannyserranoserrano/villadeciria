-- Permite cambiar el voto en las encuestas.
-- El cliente hace upsert (ON CONFLICT poll_id,user_id), que requiere una
-- política de UPDATE además de la de INSERT. Sin ella, cambiar el voto fallaba.
drop policy if exists poll_votes_update on public.poll_votes;
create policy poll_votes_update on public.poll_votes
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
