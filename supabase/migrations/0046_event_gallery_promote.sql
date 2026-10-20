-- Pasar manualmente las fotos de un evento a la galería «Eventos realizados».
--
-- El botón del panel llama a la función (solo service_role, tras comprobar que
-- el usuario es admin o creador del evento). Copia las fotos a site_gallery con
-- la subcategoría del nombre del evento y es idempotente: no duplica imágenes
-- que ya estén en esa subcategoría.
--
-- Por defecto no encola el aviso de WhatsApp (son fotos antiguas); se puede
-- pedir con p_notify => true.

-- El trigger de avisos respeta app.skip_gallery_notify (transacción local).
create or replace function public.notify_gallery_whatsapp() returns trigger
    language plpgsql security definer
    set search_path to 'public'
    as $$
begin
  if coalesce(current_setting('app.skip_gallery_notify', true), '') = 'on' then
    return new;
  end if;
  insert into public.whatsapp_queue (text) values ('nueva-foto');
  return new;
end;
$$;

create or replace function public.promote_event_images_to_gallery(
  p_event_id integer,
  p_notify boolean default false
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_cover text;
  v_added integer := 0;
begin
  select coalesce(nullif(name, ''), 'Evento')
    into v_name
    from public.events
   where id = p_event_id;

  if v_name is null then
    raise exception 'Evento no encontrado';
  end if;

  select image
    into v_cover
    from public.event_images
   where event_id = p_event_id
   order by id
   limit 1;

  if v_cover is null then
    return 0;
  end if;

  if not p_notify then
    perform set_config('app.skip_gallery_notify', 'on', true);
  end if;

  insert into public.site_gallery_subcategories (category, title, cover_image)
  values ('eventos-realizados', v_name, v_cover)
  on conflict (category, title) do update
    set cover_image = coalesce(public.site_gallery_subcategories.cover_image, excluded.cover_image);

  insert into public.site_gallery (category, group_title, image, position)
  select 'eventos-realizados', v_name, ei.image, 0
    from public.event_images ei
   where ei.event_id = p_event_id
     and not exists (
       select 1
         from public.site_gallery g
        where g.category = 'eventos-realizados'
          and g.group_title = v_name
          and g.image = ei.image
     );
  get diagnostics v_added = row_count;

  return v_added;
end;
$$;

revoke all on function public.promote_event_images_to_gallery(integer, boolean) from public;
revoke all on function public.promote_event_images_to_gallery(integer, boolean) from anon, authenticated;
grant execute on function public.promote_event_images_to_gallery(integer, boolean) to service_role;
