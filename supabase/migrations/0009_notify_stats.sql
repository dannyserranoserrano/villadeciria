-- Estadísticas de avisos para el panel (nº de suscriptores y de push).
create or replace function public.notify_stats()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'subscribers', (select count(*) from public.newsletter_subscriptions where enabled),
    'subscribers_total', (select count(*) from public.newsletter_subscriptions),
    'push', (select count(*) from public.push_subscriptions)
  );
$$;

grant execute on function public.notify_stats() to authenticated;
