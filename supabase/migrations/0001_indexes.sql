-- Índices para consultas frecuentes de las funciones nuevas.
create index if not exists poll_votes_poll_idx on public.poll_votes (poll_id);
create index if not exists world_neighbors_country_idx on public.world_neighbors (country);
