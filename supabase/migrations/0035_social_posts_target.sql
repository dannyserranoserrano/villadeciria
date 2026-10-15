-- Grupo de WhatsApp destino de una publicación del calendario de redes.
alter table public.social_posts add column if not exists target text;
