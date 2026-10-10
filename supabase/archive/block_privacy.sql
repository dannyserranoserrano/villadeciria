-- ============================================================
-- Privacidad: contadores públicos sin exponer perfiles (H1)
-- ============================================================
create or replace function public.public_stats()
returns json language sql security definer set search_path = public stable as $$
  select json_build_object(
    'events', (select count(*) from public.events),
    'photos', (select count(*) from public.site_gallery),
    'users',  (select count(*) from public.profiles)
  );
$$;

grant execute on function public.public_stats() to anon, authenticated;

-- Los perfiles (nombre/apellidos/ciudad) solo los ven usuarios autenticados
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select using (auth.uid() is not null);
