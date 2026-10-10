-- ============================================================
-- #9 — Imágenes de eventos (sección "Eventos realizados")
-- ============================================================
create table if not exists public.event_images (
  id          serial primary key,
  event_id    integer not null references public.events(id) on delete cascade,
  image       text not null,
  user_id     uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists idx_event_images_event on public.event_images(event_id);

alter table public.event_images enable row level security;

-- Lectura pública (aparecen en la galería)
drop policy if exists event_images_select on public.event_images;
create policy event_images_select on public.event_images
  for select using (true);

-- Solo el creador del evento o un admin pueden añadir
drop policy if exists event_images_insert on public.event_images;
create policy event_images_insert on public.event_images
  for insert with check (
    auth.uid() is not null and (
      public.is_admin() or exists (
        select 1 from public.events e
        where e.id = event_id and e.user_create_id = auth.uid()
      )
    )
  );

-- Borrar: admin, quien la subió, o el creador del evento
drop policy if exists event_images_delete on public.event_images;
create policy event_images_delete on public.event_images
  for delete using (
    public.is_admin() or user_id = auth.uid() or exists (
      select 1 from public.events e
      where e.id = event_id and e.user_create_id = auth.uid()
    )
  );
