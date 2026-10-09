-- ============================================================
-- Villa de Ciria — contenido del sitio (Supabase)
-- Lectura pública; escritura solo para administradores (role = 1).
-- Reutiliza la función public.is_admin() del esquema de Kedamos.
-- ============================================================

-- Puntos de interés
create table if not exists public.site_places (
  id              integer primary key,
  name            text not null,
  description     text,
  icon            text,
  tags            text[] default '{}',
  coords          text,
  image           text,
  service_contact text,
  featured        boolean default false,
  position        integer default 0
);

-- Información (historia, arquitectura, gastronomía…)
create table if not exists public.site_info (
  key         text primary key,
  title       text,
  image       text,
  description text
);

-- Actividades turísticas / rutas
create table if not exists public.site_activities (
  id          integer primary key,
  name        text,
  description text,
  type        text,
  difficulty  text,
  season      text,
  image       text,
  position    integer default 0
);

-- Festividades
create table if not exists public.site_festivities (
  id          integer primary key,
  name        text,
  description text,
  place       text,
  date        text,
  type        text,
  image       text,
  position    integer default 0
);

-- Textos legales
create table if not exists public.site_legal (
  key         text primary key,
  title       text,
  description text
);

-- Galería de vídeos (YouTube)
create table if not exists public.site_videos (
  id          serial primary key,
  youtube_id  text not null,
  title       text,
  position    integer default 0
);

-- Galería de imágenes (categorías/subgrupos)
create table if not exists public.site_gallery (
  id          serial primary key,
  category    text not null,
  group_title text,
  image       text not null,
  position    integer default 0
);

-- ---- RLS ----
alter table public.site_places      enable row level security;
alter table public.site_info        enable row level security;
alter table public.site_activities  enable row level security;
alter table public.site_festivities enable row level security;
alter table public.site_legal       enable row level security;
alter table public.site_videos      enable row level security;
alter table public.site_gallery     enable row level security;

do $$
declare t text;
begin
  foreach t in array array['site_places','site_info','site_activities','site_festivities','site_legal','site_videos','site_gallery']
  loop
    execute format('drop policy if exists %I_select on public.%I', t, t);
    execute format('create policy %I_select on public.%I for select using (true)', t, t);
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format('create policy %I_write on public.%I for all using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;
