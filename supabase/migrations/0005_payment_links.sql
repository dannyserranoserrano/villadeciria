-- Enlace de pago opcional (Bizum del banco, Revolut, transferencia, etc.).
-- Permite al vendedor/organizador compartir un enlace de pago sin exponer su
-- teléfono. La web no gestiona el cobro: solo ofrece el botón al comprador.
alter table public.events
  add column if not exists payment_link text;

alter table public.lottery_offers
  add column if not exists payment_link text;
