-- Copia de seguridad semanal de la base de datos a R2.
insert into public.automations (key, label, description, enabled, hour, day) values
  ('db_backup', 'Copia de seguridad de la base de datos', 'Volcado semanal a Cloudflare R2 (conserva las 8 últimas).', true, 4, 0)
on conflict (key) do nothing;
