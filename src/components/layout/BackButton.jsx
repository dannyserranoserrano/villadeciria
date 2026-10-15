import { useNavigate } from "react-router-dom";

/**
 * Botón «Volver»: lleva a la pantalla **superior** (sección padre) o a la
 * **home**. `to` (por defecto "/") es el destino; en subpáginas de admin se usa
 * "/admin" y en las de eventos "/eventos". Se acepta `fallback` como alias.
 */
export default function BackButton({ to, fallback = "/", label = "Volver", className = "" }) {
  const navigate = useNavigate();
  const dest = to || fallback;
  return (
    <button
      type="button"
      onClick={() => navigate(dest)}
      className={`mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline ${className}`}
    >
      <i className="ri-arrow-left-line text-base" /> {label}
    </button>
  );
}
