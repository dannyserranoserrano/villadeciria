-- Tarea 3: comportamiento de borrados.
--
-- 1) Una actividad que esté en uso por eventos NO se puede borrar (RESTRICT);
--    hay que reasignar esos eventos a otra actividad primero.
-- 2) Al borrar un evento, sus imágenes se MUEVEN a la galería (categoría
--    'eventos-realizados', subcarpeta = nombre del evento) para conservarlas y
--    poder gestionarlas desde el panel. Los objetos de R2 se mantienen.

-- 1) Actividad en uso: bloquear el borrado.
alter table public.events drop constraint if exists events_activity_id_fkey;
alter table public.events
  add constraint events_activity_id_fkey
  foreign key (activity_id) references public.activities(id) on delete restrict;

-- 2) Categoría de galería para las fotos de eventos realizados.
insert into public.site_gallery_categories (key, title, description, position)
values ('eventos-realizados', 'Eventos realizados', 'Fotos de eventos ya celebrados.', 100)
on conflict (key) do nothing;

create or replace function public.move_event_images_to_gallery()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.site_gallery (category, group_title, image, position)
  select 'eventos-realizados', coalesce(nullif(old.name, ''), 'Evento'), ei.image, 0
  from public.event_images ei
  where ei.event_id = old.id;
  return old;
end;
$$;

drop trigger if exists trg_move_event_images on public.events;
create trigger trg_move_event_images
  before delete on public.events
  for each row execute function public.move_event_images_to_gallery();
