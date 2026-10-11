-- Datos de pago propios de cada evento/oferta (los pone quien crea el evento o
-- la venta). El catálogo de métodos de pago del panel deja de guardar datos
-- personales (teléfono, IBAN): esos son privados de cada persona.
alter table public.events
  add column if not exists payment_details text;

alter table public.lottery_offers
  add column if not exists payment_details text;

alter table public.payment_methods
  drop column if exists details;
