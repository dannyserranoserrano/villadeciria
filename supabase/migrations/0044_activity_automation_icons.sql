-- Icono representativo para los tipos de actividad y para las automatizaciones.
alter table public.activities add column if not exists icon text;
alter table public.automations add column if not exists icon text;
