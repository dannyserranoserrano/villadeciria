-- Historial de ejecuciones de las automatizaciones (para el panel).
create table if not exists public.automation_runs (
  id bigserial primary key,
  automation_key text not null,
  label text,
  channel text,
  target text,
  text text,
  image_url text,
  status text not null default 'ok',   -- ok | error
  error text,
  manual boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists automation_runs_key_idx
  on public.automation_runs (automation_key, created_at desc);

alter table public.automation_runs enable row level security;

drop policy if exists automation_runs_select on public.automation_runs;
create policy automation_runs_select on public.automation_runs
  for select using (public.is_admin());
