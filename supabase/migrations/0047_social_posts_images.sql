-- Soporte de varias imágenes por publicación en redes.
alter table public.social_posts add column if not exists image_urls text[];

-- Rellena el array con la imagen única existente.
update public.social_posts
   set image_urls = array[image_url]
 where image_url is not null
   and (image_urls is null or array_length(image_urls, 1) is null);
