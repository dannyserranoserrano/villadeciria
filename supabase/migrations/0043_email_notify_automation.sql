-- Avisos por correo: qué tipos de aviso se envían a los suscriptores por email.
insert into public.automations (key, label, description, enabled, config) values
  ('email_notify', 'Avisos por correo', 'Envía por correo los avisos (nuevos eventos, actividades, galerías y recordatorios) a los suscriptores que los tienen activados.', true, '{"events":true,"activities":true,"gallery":true,"reminders":true}'::jsonb)
on conflict (key) do nothing;
