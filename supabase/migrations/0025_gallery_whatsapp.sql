-- Aviso al grupo de WhatsApp cuando se añaden fotos nuevas a la galería.
-- Un trigger encola; notify-events.mjs agrupa y envía al grupo.
create table if not exists public.whatsapp_queue (
  id bigserial primary key,
  text text not null default 'nueva-foto',
  sent boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.whatsapp_queue enable row level security;

create or replace function public.notify_gallery_whatsapp() returns trigger
    language plpgsql security definer
    set search_path to 'public'
    as $$
begin
  insert into public.whatsapp_queue (text) values ('nueva-foto');
  return new;
end;
$$;

drop trigger if exists trg_gallery_whatsapp on public.site_gallery;
create trigger trg_gallery_whatsapp
  after insert on public.site_gallery
  for each row execute function public.notify_gallery_whatsapp();
