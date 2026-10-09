-- ============================================================
-- Bloque B — Categorías de galería + icono en eventos
-- ============================================================

-- Categorías de la galería (para la sección Galería Multimedia)
create table if not exists public.site_gallery_categories (
  key         text primary key,
  title       text not null,
  description text,
  cover_image text,
  position    integer default 0
);

alter table public.site_gallery_categories enable row level security;

drop policy if exists site_gallery_categories_select on public.site_gallery_categories;
create policy site_gallery_categories_select on public.site_gallery_categories
  for select using (true);

drop policy if exists site_gallery_categories_write on public.site_gallery_categories;
create policy site_gallery_categories_write on public.site_gallery_categories
  for all using (public.is_admin()) with check (public.is_admin());

-- Icono representativo del evento
alter table public.events add column if not exists icon text;

-- Categorías iniciales (las actuales)
insert into public.site_gallery_categories (key, title, description, cover_image, position) values
  ('calles', 'Calles Empinadas', 'Recorre las antiguas calles con sus características subidas',
   'https://pub-904123caa401424b885eabfcec0731d6.r2.dev/site/images/Calles/IMG_1015.webp', 0),
  ('paisajes', 'Paisajes Naturales', 'Entornos naturales de extraordinaria belleza que rodean la villa',
   'https://pub-904123caa401424b885eabfcec0731d6.r2.dev/site/images/Paisajes/DSC_0257.webp', 1),
  ('festividades', 'Festividades Locales', 'Fiestas y tradiciones que celebramos cada año con entusiasmo.',
   'https://pub-904123caa401424b885eabfcec0731d6.r2.dev/site/images/Festividades/SemanaSanta/IMG_20250420_115930.webp', 2)
on conflict (key) do update set
  title = excluded.title,
  description = excluded.description,
  cover_image = excluded.cover_image,
  position = excluded.position;
