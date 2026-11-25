import { useSpeech } from "@/lib/speech";

/**
 * Botón de lectura en voz alta con tres estados:
 * Escuchar → Pausar → Continuar.
 */
export default function SpeechButton({
  id,
  text,
  label = "Escuchar",
  className = "btn btn-outline",
  rate = 0.95,
  lang = "es-ES",
}) {
  const { status, toggle } = useSpeech(id);
  const playing = status === "playing";
  const paused = status === "paused";

  if (!String(text || "").trim()) return null;

  return (
    <button
      type="button"
      onClick={() => toggle(text, { rate, lang })}
      className={className}
      aria-pressed={playing || paused}
      aria-label={playing ? "Pausar lectura" : paused ? "Continuar lectura" : label}
    >
      <i className={playing ? "ri-pause-line" : paused ? "ri-play-line" : "ri-volume-up-line"} aria-hidden="true" />
      {playing ? "Pausar" : paused ? "Continuar" : label}
    </button>
  );
}
