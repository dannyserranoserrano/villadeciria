-- Visibilidad de las categorías de galería: `is_public` permite verlas sin
-- iniciar sesión. Lo configura el propietario.
alter table public.site_gallery_categories
  add column if not exists is_public boolean not null default false;
