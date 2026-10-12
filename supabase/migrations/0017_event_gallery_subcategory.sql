-- Al borrar un evento, además de mover sus fotos a site_gallery, crear la
-- subcategoría correspondiente (con portada) en la galería para que se muestre
-- bien (tarjeta de subcategoría) en la web.
create or replace function public.move_event_images_to_gallery()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := coalesce(nullif(old.name, ''), 'Evento');
  v_cover text;
begin
  select image into v_cover
  from public.event_images
  where event_id = old.id
  order by id
  limit 1;

  if v_cover is not null then
    insert into public.site_gallery_subcategories (category, title, cover_image)
    select 'eventos-realizados', v_name, v_cover
    where not exists (
      select 1 from public.site_gallery_subcategories
      where category = 'eventos-realizados' and title = v_name
    );
  end if;

  insert into public.site_gallery (category, group_title, image, position)
  select 'eventos-realizados', v_name, ei.image, 0
  from public.event_images ei
  where ei.event_id = old.id;

  return old;
end;
$$;
