-- Migra las URLs de imágenes de R2 del dominio de desarrollo (r2.dev) al
-- dominio propio (cdn.villadeciria.com).
--
-- EJECUTAR SOLO cuando el dominio personalizado esté creado en Cloudflare y
-- sirviendo el bucket (Settings → Custom Domains en R2).
--
-- Uso:
--   psql "$DATABASE_URL" -f scripts/archive/r2-custom-domain.sql
--
-- Nota: es idempotente (solo toca las filas con r2.dev). Las subidas nuevas ya
-- usarán el dominio propio en cuanto se actualice R2_PUBLIC_URL en
-- media-service/.env y se reinicie el servicio.

begin;

update public.site_places
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://cdn.villadeciria.com')
  where image like '%r2.dev%';

update public.site_info
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://cdn.villadeciria.com')
  where image like '%r2.dev%';

update public.site_activities
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://cdn.villadeciria.com')
  where image like '%r2.dev%';

update public.site_festivities
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://cdn.villadeciria.com')
  where image like '%r2.dev%';

update public.site_gallery
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://cdn.villadeciria.com')
  where image like '%r2.dev%';

update public.site_gallery_categories
  set cover_image = replace(cover_image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://cdn.villadeciria.com')
  where cover_image like '%r2.dev%';

update public.site_gallery_subcategories
  set cover_image = replace(cover_image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://cdn.villadeciria.com')
  where cover_image like '%r2.dev%';

update public.event_images
  set image = replace(image, 'https://pub-904123caa401424b885eabfcec0731d6.r2.dev', 'https://cdn.villadeciria.com')
  where image like '%r2.dev%';

commit;
