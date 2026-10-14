-- Aviso previo de eventos al grupo (X minutos antes), con mensaje de IA.
alter table public.automations add column if not exists minutes int;
alter table public.events add column if not exists whatsapp_reminded boolean not null default false;

insert into public.automations (key, label, description, enabled, hour, day, minutes) values
  ('event_reminder', 'Aviso de evento al grupo', 'Publica en el grupo de WhatsApp un aviso (con IA) unos minutos antes de cada evento.', true, null, null, 10)
on conflict (key) do nothing;
