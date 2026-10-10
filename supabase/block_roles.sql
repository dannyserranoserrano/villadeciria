-- ============================================================
-- T1 — Roles: 0 usuario · 1 administrador · 2 propietario
-- Propietario = villadeciria@gmail.com (no degradable)
-- ============================================================

-- Función: administrador o superior (role >= 1)
create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role >= 1);
$$;

-- Función: propietario (role = 2)
create or replace function public.is_owner()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 2);
$$;

-- La gestión de perfiles (incl. cambio de rol) solo la hace el propio usuario o el propietario
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update using (auth.uid() = id or public.is_owner());

-- Nombrar propietario a la cuenta principal
update public.profiles set role = 2
where id = (select id from auth.users where email = 'villadeciria@gmail.com');
