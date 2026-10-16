-- Acompañantes en una inscripción a un evento: lista de nombres (jsonb array).
-- Solo el dueño de la inscripción puede modificarlos (política de UPDATE).
alter table public.reserves add column if not exists guests jsonb not null default '[]'::jsonb;

drop policy if exists reserves_update on public.reserves;
create policy reserves_update on public.reserves
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
