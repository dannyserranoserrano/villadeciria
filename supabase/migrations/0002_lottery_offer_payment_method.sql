-- Método de pago en las ofertas de lotería.
-- Lo elige quien publica la oferta (vendedor), no quien se apunta. Los apuntes
-- heredan este método; `lottery_entries.payment_method_id` se conserva por
-- compatibilidad y para dejar constancia del pago acordado.
alter table public.lottery_offers
  add column if not exists payment_method_id integer;

alter table only public.lottery_offers
  add constraint lottery_offers_payment_method_id_fkey
  foreign key (payment_method_id) references public.payment_methods(id)
  on delete set null;

create index if not exists idx_lottery_offers_payment_method
  on public.lottery_offers (payment_method_id);
