-- Visibilidad en la página pública de Comunidad (algunos grupos son solo internos).
alter table public.community_links add column if not exists visible boolean not null default true;
