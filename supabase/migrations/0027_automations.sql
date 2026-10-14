-- Panel de automatizaciones: permite ver/activar/cambiar horarios desde el panel.
create table if not exists public.automations (
  key text primary key,
  label text not null,
  description text,
  enabled boolean not null default true,
  hour int,          -- hora (0-23) para las diarias
  day int,           -- día de la semana (0=domingo..6=sábado) para las semanales
  updated_at timestamptz not null default now()
);

alter table public.automations enable row level security;

drop policy if exists automations_select on public.automations;
create policy automations_select on public.automations
  for select using (public.is_admin());

insert into public.automations (key, label, description, enabled, hour, day) values
  ('daily_weather', 'Buenos días + tiempo', 'Saludo diario con la previsión del tiempo al grupo de WhatsApp.', true, 10, null),
  ('auto_publish', 'Auto-publicación diaria', 'Publica cada día una foto de la galería en Facebook e Instagram con texto e hashtags.', true, 11, null),
  ('social_report', 'Informe semanal de redes', 'Envía por correo las métricas de Facebook e Instagram.', true, 9, 1),
  ('lottery_digest', 'Resumen diario de lotería', 'Avisa al oferente de las solicitudes nuevas (email y push).', true, 20, null),
  ('gallery_notify', 'Aviso de galería', 'Avisa al grupo de WhatsApp cuando se suben fotos nuevas a la galería.', true, null, null),
  ('whatsapp_notify_group', 'Avisos en el grupo', 'Publica los avisos (nuevos eventos, actividades y galerías) en el grupo de WhatsApp.', true, null, null)
on conflict (key) do nothing;
