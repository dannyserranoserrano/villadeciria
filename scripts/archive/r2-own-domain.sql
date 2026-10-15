-- Migra las URLs de imágenes de R2 para servirlas desde el propio dominio
-- (https://villadeciria.com/media-img/...), evitando depender de r2.dev, que
-- algunas redes bloquean.
--
-- EJECUTAR después de:
--   1) desplegar el media-service con el endpoint /image y el vhost con el
--      proxy /media-img (./deploy/prod.sh),
--   2) poner R2_PUBLIC_URL=https://villadeciria.com/media-img en
--      media-service/.env y reiniciar villadeciria-media.
--
-- Uso:
--   psql "$DATABASE_URL" -f scripts/archive/r2-own-domain.sql

begin;

update public.site_places
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://villadeciria.com/media-img')
  where image like '%r2.dev%';

update public.site_info
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://villadeciria.com/media-img')
  where image like '%r2.dev%';

update public.site_activities
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://villadeciria.com/media-img')
  where image like '%r2.dev%';

update public.site_festivities
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://villadeciria.com/media-img')
  where image like '%r2.dev%';

update public.site_gallery
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://villadeciria.com/media-img')
  where image like '%r2.dev%';

update public.site_gallery_categories
  set cover_image = replace(cover_image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://villadeciria.com/media-img')
  where cover_image like '%r2.dev%';

update public.site_gallery_subcategories
  set cover_image = replace(cover_image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://villadeciria.com/media-img')
  where cover_image like '%r2.dev%';

update public.event_images
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://villadeciria.com/media-img')
  where image like '%r2.dev%';

commit;
