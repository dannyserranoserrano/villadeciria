-- Días personalizados para automatizaciones (varios días de la semana).
alter table public.automations add column if not exists days smallint[];
