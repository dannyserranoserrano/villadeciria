-- Id del vídeo subido a YouTube (borrador) desde la bandeja de Fotos del grupo.
alter table public.whatsapp_media add column if not exists youtube_id text;
