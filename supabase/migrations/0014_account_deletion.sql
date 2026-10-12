-- Tarea 4: borrado de la propia cuenta.
--
-- Al eliminar la cuenta se conserva su contenido, cambiando la referencia a
-- «usuario eliminado» (columna a NULL). events/event_images/lottery ya eran
-- SET NULL; aquí se cambian messages y world_neighbors (antes CASCADE).
alter table public.messages drop constraint if exists messages_user_id_fkey;
alter table public.messages
  add constraint messages_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

alter table public.world_neighbors drop constraint if exists world_neighbors_user_id_fkey;
alter table public.world_neighbors
  add constraint world_neighbors_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;
