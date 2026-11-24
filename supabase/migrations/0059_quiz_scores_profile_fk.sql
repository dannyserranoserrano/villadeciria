-- Permite que PostgREST relacione quiz_scores con profiles para mostrar el
-- nombre del jugador en la clasificación.
ALTER TABLE public.quiz_scores
  ADD CONSTRAINT quiz_scores_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
