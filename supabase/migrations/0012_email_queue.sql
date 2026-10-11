-- Cola de correos de confirmación (reservas de eventos y apuntes de lotería).
-- El frontend encola el correo al propio usuario; notify-events.mjs los envía.
create table if not exists public.email_queue (
  id bigserial primary key,
  to_email text not null,
  subject text not null,
  html text not null,
  sent boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.email_queue enable row level security;

-- Cada usuario solo puede encolar correos para su propio email.
drop policy if exists email_queue_insert on public.email_queue;
create policy email_queue_insert on public.email_queue
  for insert to authenticated
  with check (to_email = (auth.jwt() ->> 'email'));

drop policy if exists email_queue_select on public.email_queue;
create policy email_queue_select on public.email_queue
  for select using (public.is_admin());

create index if not exists idx_email_queue_sent on public.email_queue (sent);
