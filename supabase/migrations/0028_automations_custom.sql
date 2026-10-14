-- Automatizaciones personalizadas (creadas desde el panel).
-- `kind='builtin'` para las internas; `kind='custom'` para las del panel.
alter table public.automations add column if not exists kind text not null default 'builtin';
alter table public.automations add column if not exists channel text;        -- whatsapp | facebook | instagram | email
alter table public.automations add column if not exists target text;         -- chat id (WhatsApp) o email
alter table public.automations add column if not exists content_mode text;   -- manual | ai
alter table public.automations add column if not exists prompt text;         -- tema/puntos para la IA
alter table public.automations add column if not exists text text;           -- texto manual
alter table public.automations add column if not exists image_url text;      -- imagen (opcional)
alter table public.automations add column if not exists schedule text;       -- once | daily | weekly
alter table public.automations add column if not exists run_at timestamptz;  -- para schedule='once'
alter table public.automations add column if not exists last_run timestamptz;
