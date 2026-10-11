-- Avisos de lotería al oferente.
-- `contact_email` guarda el correo del creador de la oferta (por defecto su
-- correo de registro). `notified` marca los apuntes ya incluidos en un aviso,
-- para enviar un resumen diario solo con las solicitudes nuevas.
alter table public.lottery_offers
  add column if not exists contact_email text;

alter table public.lottery_entries
  add column if not exists notified boolean not null default false;

-- Los apuntes ya existentes no deben generar avisos retroactivos.
update public.lottery_entries set notified = true;

create index if not exists idx_lottery_entries_notified
  on public.lottery_entries (notified);
