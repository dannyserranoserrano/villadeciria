-- Clasificación del quiz agregada por usuario: una sola fila por jugador con
-- la suma total de sus puntos. Permite filtrar por nivel (opcional).
DROP FUNCTION IF EXISTS public.quiz_leaderboard(integer);

CREATE OR REPLACE FUNCTION public.quiz_leaderboard(p_limit integer DEFAULT 5, p_level text DEFAULT NULL)
RETURNS TABLE(score integer, total integer, level text, name text, surname text, created_at timestamptz)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(SUM(q.score), 0)::integer AS score,
    COALESCE(SUM(q.total), 0)::integer AS total,
    COALESCE(p_level, 'total') AS level,
    p.name,
    p.surname,
    MAX(q.created_at) AS created_at
  FROM public.quiz_scores q
  LEFT JOIN public.profiles p ON p.id = q.user_id
  WHERE p_level IS NULL OR q.level = p_level
  GROUP BY q.user_id, p.name, p.surname
  ORDER BY SUM(q.score) DESC, MAX(q.created_at) ASC
  LIMIT GREATEST(1, LEAST(p_limit, 50));
$$;

GRANT EXECUTE ON FUNCTION public.quiz_leaderboard(integer, text) TO anon, authenticated;
