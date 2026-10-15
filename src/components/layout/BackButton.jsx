import { useNavigate } from "react-router-dom";

/**
 * Botón «Volver» para las páginas: vuelve a la pantalla anterior y, si no hay
 * historial (entrada directa), va a `fallback`.
 */
export default function BackButton({ fallback = "/", label = "Volver", className = "" }) {
  const navigate = useNavigate();

  const goBack = () => {
    const idx = window.history.state?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate(fallback);
  };

  return (
    <button
      type="button"
      onClick={goBack}
      className={`mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline ${className}`}
    >
      <i className="ri-arrow-left-line text-base" /> {label}
    </button>
  );
}
