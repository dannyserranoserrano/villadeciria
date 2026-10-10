import { useState } from "react";

/**
 * Sección plegable (acordeón): empieza retraída y se despliega al pulsar la
 * cabecera. Útil para descargar pantallas con muchos bloques (p. ej. el perfil).
 */
export default function Collapsible({ title, icon, children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 p-5 text-left"
      >
        <span className="flex items-center gap-2 text-xl font-medium text-gray-800 dark:text-gray-100">
          {icon && <i className={`${icon} text-primary`} />}
          {title}
        </span>
        <i className={`ri-arrow-down-s-line text-2xl text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="border-t border-gray-100 p-5 dark:border-gray-700">{children}</div>}
    </div>
  );
}
