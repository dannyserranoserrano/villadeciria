-- Mensajes del grupo de WhatsApp (gateway OpenWA autoalojado).
-- El servicio de medios los recibe por webhook y los guarda; el panel los lee.
create table if not exists public.whatsapp_messages (
  id bigserial primary key,
  wa_message_id text unique,
  session_id text,
  chat_id text,
  chat_name text,
  is_group boolean not null default false,
  author text,
  author_name text,
  body text,
  media_type text,
  direction text not null default 'in',
  created_at timestamptz not null default now()
);

create index if not exists whatsapp_messages_created_idx
  on public.whatsapp_messages (created_at desc);

alter table public.whatsapp_messages enable row level security;

-- Los escribe el servicio de medios (clave de servicio, salta la RLS); el panel
-- los lee como administrador.
drop policy if exists whatsapp_messages_select on public.whatsapp_messages;
create policy whatsapp_messages_select on public.whatsapp_messages
  for select using (public.is_admin());
