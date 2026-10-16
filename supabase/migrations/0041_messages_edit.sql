-- Edición de mensajes propios del chat de la comunidad.
alter table public.messages add column if not exists edited_at timestamptz;

drop policy if exists messages_update on public.messages;
create policy messages_update on public.messages
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
