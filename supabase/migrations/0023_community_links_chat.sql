-- Enlaza cada grupo/canal con su id de chat de WhatsApp (para enviar/recibir)
-- y marca si se reciben fotos/vídeos de ese grupo para la bandeja.
alter table public.community_links add column if not exists chat_id text;
alter table public.community_links add column if not exists receive_media boolean not null default false;
