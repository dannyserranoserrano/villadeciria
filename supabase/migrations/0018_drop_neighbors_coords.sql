-- Las coordenadas de "Vecinos por el mundo" ya no se usan (el muro no pide
-- latitud/longitud). Se eliminan las columnas.
alter table public.world_neighbors drop column if exists lat;
alter table public.world_neighbors drop column if exists lng;
