-- Tabla para "me gusta" en fotos de la galería.
CREATE TABLE IF NOT EXISTS public.gallery_likes (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_id integer NOT NULL REFERENCES public.site_gallery(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, image_id)
);

CREATE INDEX IF NOT EXISTS idx_gallery_likes_image ON public.gallery_likes(image_id);
CREATE INDEX IF NOT EXISTS idx_gallery_likes_user ON public.gallery_likes(user_id);

-- RLS
ALTER TABLE public.gallery_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY gallery_likes_select ON public.gallery_likes
  FOR SELECT USING (true);

CREATE POLICY gallery_likes_insert ON public.gallery_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY gallery_likes_delete ON public.gallery_likes
  FOR DELETE USING (auth.uid() = user_id);

-- Función para contar likes por imagen
CREATE OR REPLACE FUNCTION public.gallery_like_count(p_image_id integer)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT COUNT(*)::integer FROM public.gallery_likes WHERE image_id = p_image_id;
$$;

-- Función para saber si un usuario ha dado like
CREATE OR REPLACE FUNCTION public.gallery_user_liked(p_user_id uuid, p_image_id integer)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (SELECT 1 FROM public.gallery_likes WHERE user_id = p_user_id AND image_id = p_image_id);
$$;
