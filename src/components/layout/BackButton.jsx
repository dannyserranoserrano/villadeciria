import { useNavigate } from "react-router-dom";

/**
 * Botón «Volver»: lleva a la pantalla **superior** (sección padre) o a la
 * **home**. `to` (por defecto "/") es el destino; en subpáginas de admin se usa
 * "/admin" y en las de eventos "/eventos". Se acepta `fallback` como alias.
 *
 * Estilo: píldora con relieve suave (degradado + sombra) y la flecha en un chip
 * circular que se rellena de azul al pasar el ratón; coherente con el tema.
 */
export default function BackButton({ to, fallback = "/", label = "Volver", className = "", onClick }) {
  const navigate = useNavigate();
  const dest = to || fallback;
  const handleClick = onClick || (() => navigate(dest));
  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      className={`group mb-3 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gradient-to-b from-white to-gray-50 py-1.5 pl-1.5 pr-3.5 text-sm font-medium text-gray-700 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_1px_0_rgba(255,255,255,0.6)_inset] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-[0_6px_16px_rgba(37,99,235,0.18)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 active:translate-y-0 dark:border-gray-700 dark:from-gray-800 dark:to-gray-900 dark:text-gray-200 dark:shadow-[0_1px_2px_rgba(0,0,0,0.5)] dark:hover:border-primary/50 ${className}`}
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white">
        <i className="ri-arrow-left-line text-base" />
      </span>
      {label}
    </button>
  );
}
