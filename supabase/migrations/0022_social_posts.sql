-- Calendario/cola de publicaciones en redes sociales (community manager).
create table if not exists public.social_posts (
  id bigserial primary key,
  network text not null,                 -- facebook | instagram | x | whatsapp
  body text not null,                    -- texto/caption
  image_url text,                        -- imagen asociada (opcional)
  source_type text,                      -- event | gallery | whatsapp_media | manual
  source_id text,
  status text not null default 'draft',  -- draft | scheduled | published | failed
  scheduled_at timestamptz,              -- cuándo publicar
  published_at timestamptz,
  external_id text,                      -- id en la red tras publicar
  error text,
  created_by text,
  created_at timestamptz not null default now()
);

create index if not exists social_posts_status_idx
  on public.social_posts (status, scheduled_at);

alter table public.social_posts enable row level security;

-- Lo escribe el servicio de medios (clave de servicio, salta la RLS); el panel
-- lo lee/gestiona como administrador.
drop policy if exists social_posts_select on public.social_posts;
create policy social_posts_select on public.social_posts
  for select using (public.is_admin());
