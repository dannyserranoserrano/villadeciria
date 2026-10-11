-- Fecha de fin de inscripción y aviso de borrado automático.
--
-- - `events.signup_deadline`: último día para inscribirse. Pasada la fecha no
--   se admiten más reservas (RLS). El evento se elimina solo cuando pasa
--   `date_activity` y se avisa al organizador.
-- - `events.contact_email`: correo del organizador para el aviso de borrado.
-- - Loterías: se usa `lottery_offers.deadline` como fin de inscripción; no se
--   admiten apuntes después y la oferta se elimina sola al pasar la fecha.

alter table public.events
  add column if not exists signup_deadline date;

alter table public.events
  add column if not exists contact_email text;

drop policy if exists reserves_insert on public.reserves;
create policy reserves_insert on public.reserves
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.events e
      where e.id = reserves.event_id
        and (e.signup_deadline is null or e.signup_deadline >= current_date)
    )
  );

drop policy if exists lottery_entries_insert on public.lottery_entries;
create policy lottery_entries_insert on public.lottery_entries
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.lottery_offers o
      where o.id = lottery_entries.offer_id
        and (o.deadline is null or o.deadline >= current_date)
    )
  );
