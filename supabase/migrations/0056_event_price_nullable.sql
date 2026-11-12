-- Permite que el precio de un evento sea "sin definir" (NULL) en lugar de
-- forzar 0 (gratis). El frontend distingue null ("Sin definir") de 0 ("Gratis").
ALTER TABLE public.events ALTER COLUMN price DROP NOT NULL;
ALTER TABLE public.events ALTER COLUMN price SET DEFAULT NULL;
