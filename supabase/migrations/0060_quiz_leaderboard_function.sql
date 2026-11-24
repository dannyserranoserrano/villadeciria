-- Clasificación pública del quiz: devuelve solo el nombre visible y la
-- puntuación, sin exponer el resto de datos del perfil.
CREATE OR REPLACE FUNCTION public.quiz_leaderboard(p_limit integer DEFAULT 5)
RETURNS TABLE(score integer, total integer, level text, name text, surname text, created_at timestamptz)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT q.score, q.total, q.level, p.name, p.surname, q.created_at
  FROM public.quiz_scores q
  LEFT JOIN public.profiles p ON p.id = q.user_id
  ORDER BY q.score DESC, q.created_at ASC
  LIMIT GREATEST(1, LEAST(p_limit, 50));
$$;

GRANT EXECUTE ON FUNCTION public.quiz_leaderboard(integer) TO anon, authenticated;
