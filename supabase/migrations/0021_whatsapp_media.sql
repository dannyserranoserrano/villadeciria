-- Fotos y vídeos enviados por vecinos al grupo de WhatsApp, pendientes de
-- revisión/aprobación para publicarlos en la galería.
create table if not exists public.whatsapp_media (
  id bigserial primary key,
  wa_message_id text unique,
  chat_id text,
  author text,
  author_name text,
  media_type text,          -- image | video | audio | document | sticker
  mimetype text,
  r2_key text,
  media_url text,           -- URL pública (R2_PUBLIC_URL/...)
  caption text,             -- texto que acompaña al medio
  status text not null default 'pending',  -- pending | approved | rejected
  approved_by text,
  approved_at timestamptz,
  gallery_id bigint,        -- id en site_gallery si se publicó
  created_at timestamptz not null default now()
);

create index if not exists whatsapp_media_status_idx
  on public.whatsapp_media (status, created_at desc);

alter table public.whatsapp_media enable row level security;

-- Lo escribe el servicio de medios (clave de servicio, salta la RLS); el panel
-- lo lee como administrador.
drop policy if exists whatsapp_media_select on public.whatsapp_media;
create policy whatsapp_media_select on public.whatsapp_media
  for select using (public.is_admin());
