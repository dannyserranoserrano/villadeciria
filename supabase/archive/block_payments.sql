-- ============================================================
-- T3 — Métodos de pago
-- ============================================================
create table if not exists public.payment_methods (
  id        serial primary key,
  name      text not null,
  type      text default 'otro',   -- en_mano | bizum | transferencia | otro
  details   text,
  active    boolean not null default true,
  position  integer default 0
);

alter table public.payment_methods enable row level security;

drop policy if exists payment_methods_select on public.payment_methods;
create policy payment_methods_select on public.payment_methods for select using (true);

drop policy if exists payment_methods_write on public.payment_methods;
create policy payment_methods_write on public.payment_methods
  for all using (public.is_admin()) with check (public.is_admin());

-- Eventos: método de pago (opcional)
alter table public.events
  add column if not exists payment_method_id integer references public.payment_methods(id) on delete set null;

-- Datos iniciales
insert into public.payment_methods (name, type, details, position) values
  ('En mano (el día del evento)', 'en_mano', 'Se paga en efectivo el día del evento.', 0),
  ('Bizum', 'bizum', 'Teléfono de Bizum: (configúralo en el panel).', 1),
  ('Transferencia bancaria', 'transferencia', 'IBAN: (configúralo en el panel).', 2)
on conflict do nothing;
