-- ============================================================
-- #24 — Subcategorías de galería (editables) + edición de imágenes
-- ============================================================
create table if not exists public.site_gallery_subcategories (
  id        serial primary key,
  category  text not null,
  title     text not null,
  position  integer default 0,
  unique (category, title)
);

alter table public.site_gallery_subcategories enable row level security;

drop policy if exists gallery_subcats_select on public.site_gallery_subcategories;
create policy gallery_subcats_select on public.site_gallery_subcategories
  for select using (true);

drop policy if exists gallery_subcats_write on public.site_gallery_subcategories;
create policy gallery_subcats_write on public.site_gallery_subcategories
  for all using (public.is_admin()) with check (public.is_admin());

-- Sembrar con las subcategorías existentes en las imágenes
insert into public.site_gallery_subcategories (category, title, position)
select distinct category, group_title, 0
from public.site_gallery
where group_title is not null and group_title <> ''
on conflict (category, title) do nothing;
