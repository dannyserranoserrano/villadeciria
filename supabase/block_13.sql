-- ============================================================
-- #13 — Comunidad (grupos de WhatsApp / enlaces)
-- ============================================================
create table if not exists public.community_links (
  id          serial primary key,
  name        text not null,
  description text,
  url         text,
  icon        text default 'ri-whatsapp-line',
  position    integer default 0
);

alter table public.community_links enable row level security;

drop policy if exists community_links_select on public.community_links;
create policy community_links_select on public.community_links for select using (true);

drop policy if exists community_links_write on public.community_links;
create policy community_links_write on public.community_links
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.community_links (name, description, icon, position) values
  ('General', 'Grupo general de vecinos de Ciria', 'ri-whatsapp-line', 0),
  ('Fotos y vídeos de Ciria', 'Comparte fotos y vídeos del pueblo', 'ri-image-line', 1),
  ('Objetos perdidos', '¿Has perdido o encontrado algo?', 'ri-search-eye-line', 2),
  ('Especial Halloween', 'Organización y planes de Halloween', 'ri-moon-line', 3),
  ('Nocturnidades y borrachetas', 'Planes de noche y celebraciones', 'ri-fire-line', 4)
on conflict do nothing;
