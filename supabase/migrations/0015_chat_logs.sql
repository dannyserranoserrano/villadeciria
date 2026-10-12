-- Tarea 5: registro de las preguntas que se hacen al asistente.
create table if not exists public.chat_logs (
  id bigserial primary key,
  question text not null,
  created_at timestamptz not null default now()
);

alter table public.chat_logs enable row level security;

-- Cualquiera (incluido anónimo, el widget es público) puede registrar su pregunta.
drop policy if exists chat_logs_insert on public.chat_logs;
create policy chat_logs_insert on public.chat_logs
  for insert to anon, authenticated
  with check (char_length(question) between 2 and 500);

-- Solo los admins/propietario pueden leerlas.
drop policy if exists chat_logs_select on public.chat_logs;
create policy chat_logs_select on public.chat_logs
  for select using (public.is_admin());

create index if not exists idx_chat_logs_created on public.chat_logs (created_at desc);
