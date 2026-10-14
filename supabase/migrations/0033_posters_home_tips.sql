-- Cartel de la portada (imagen del último cartel analizado, visible hasta la fecha
-- de la celebración) y noticias/sugerencias de portada.
create table if not exists public.posters (
  id bigserial primary key,
  image text not null,
  title text,
  until_date date,
  created_at timestamptz not null default now()
);

alter table public.posters enable row level security;
drop policy if exists posters_select on public.posters;
create policy posters_select on public.posters for select using (true);

create table if not exists public.home_tips (
  id bigserial primary key,
  text text not null,
  icon text default 'ri-lightbulb-line',
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.home_tips enable row level security;
drop policy if exists home_tips_select on public.home_tips;
create policy home_tips_select on public.home_tips for select using (true);
drop policy if exists home_tips_write on public.home_tips;
create policy home_tips_write on public.home_tips for all using (public.is_admin()) with check (public.is_admin());

insert into public.home_tips (text, icon, position) values
  ('Crea un evento o quedada y avisa a los vecinos.', 'ri-calendar-event-line', 0),
  ('Sube las fotos de la última fiesta a la galería.', 'ri-image-add-line', 1),
  ('Apúntate a la lotería del pueblo.', 'ri-gift-line', 2),
  ('Pregunta al asistente lo que quieras saber del pueblo.', 'ri-robot-line', 3),
  ('Deja tu saludo en «Vecinos por el mundo».', 'ri-earth-line', 4),
  ('Consulta el calendario de fiestas y eventos.', 'ri-calendar-2-line', 5)
on conflict do nothing;
