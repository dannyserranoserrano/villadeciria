-- Fecha límite para automatizaciones (dejan de ejecutarse a partir de ella).
alter table public.automations add column if not exists end_at timestamptz;
