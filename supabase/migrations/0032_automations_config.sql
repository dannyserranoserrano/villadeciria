-- Configuración específica por tipo de automatización (redes, imagen, tipos de aviso…).
alter table public.automations add column if not exists config jsonb;

-- Valores por defecto para las del sistema.
update public.automations
  set config = '{"networks":["facebook","instagram"],"image":"random"}'::jsonb
  where key = 'auto_publish' and config is null;

update public.automations
  set config = '{"events":true,"activities":true,"gallery":true}'::jsonb
  where key = 'whatsapp_notify_group' and config is null;

-- Limpia hora/día que no aplicaban a "Avisos en el grupo".
update public.automations set hour = null, minutes = null, day = null where key = 'whatsapp_notify_group';
