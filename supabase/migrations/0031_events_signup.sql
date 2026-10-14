-- Distinguir entre evento con inscripción y actividad informativa (solo aviso).
-- signup_enabled = false → se muestra en el calendario pero no permite apuntarse
-- (el precio es solo informativo).
alter table public.events add column if not exists signup_enabled boolean not null default true;
