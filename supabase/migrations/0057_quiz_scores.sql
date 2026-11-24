-- Tabla para guardar las mejores marcas del quiz por usuario y nivel.
CREATE TABLE IF NOT EXISTS public.quiz_scores (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score integer NOT NULL DEFAULT 0,
  total integer NOT NULL DEFAULT 0,
  level text NOT NULL DEFAULT 'facil',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_scores_user ON public.quiz_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_scores_level_score ON public.quiz_scores(level, score DESC);

-- RLS
ALTER TABLE public.quiz_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY quiz_scores_select ON public.quiz_scores
  FOR SELECT USING (true);

CREATE POLICY quiz_scores_insert ON public.quiz_scores
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Función para obtener el mejor score por usuario y nivel
CREATE OR REPLACE FUNCTION public.quiz_best_score(p_user_id uuid, p_level text)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT COALESCE(MAX(score), 0) FROM public.quiz_scores WHERE user_id = p_user_id AND level = p_level;
$$;
