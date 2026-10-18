-- Visibilidad de las categorías de galería: `visible` oculta la categoría del
-- sitio público (galería) y de los avisos de "nueva galería". Por defecto, visible.
alter table public.site_gallery_categories
  add column if not exists visible boolean not null default true;
