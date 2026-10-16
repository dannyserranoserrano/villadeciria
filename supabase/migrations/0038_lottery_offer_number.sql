-- Número de lotería que se juega (obligatorio desde la app; los antiguos pueden quedar null).
alter table public.lottery_offers add column if not exists number text;
