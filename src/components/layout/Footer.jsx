import { Link } from "react-router-dom";
import { SOCIAL } from "@/lib/social";
import { useSuggestion } from "@/lib/suggestionContext";

export default function Footer() {
  const { openSuggestion } = useSuggestion();
  return (
    <footer className="bg-gray-900 py-6 text-white md:py-10">
      <div className="container mx-auto px-4 py-2 md:py-6">
        <div className="flex flex-col items-center text-center">
          <Link to="/" className="font-pacifico mb-3 block text-2xl">
            Villa de Ciria
          </Link>
          <div className="flex justify-center space-x-4">
            {SOCIAL.map((s) => (
              <a
                key={s.icon}
                href={s.href}
                target="_blank"
                rel="noopener"
                aria-label={s.label}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-700 transition-colors hover:bg-primary"
              >
                <i className={`${s.icon} text-white`} />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between border-t border-gray-700 pt-4 text-center">
          <p className="mb-3 text-xs text-gray-400 md:mb-0 md:text-sm">© 2026 Villa de Ciria. Todos los derechos reservados.</p>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            <Link to="/legal/privacidad" className="text-xs text-gray-400 transition-colors hover:text-primary md:text-sm">
              Política de Privacidad
            </Link>
            <Link to="/legal/terminos" className="text-xs text-gray-400 transition-colors hover:text-primary md:text-sm">
              Términos y Condiciones
            </Link>
            <Link to="/legal/aviso" className="text-xs text-gray-400 transition-colors hover:text-primary md:text-sm">
              Aviso Legal
            </Link>
            <Link to="/legal/loteria" className="text-xs text-gray-400 transition-colors hover:text-primary md:text-sm">
              Lotería y pagos
            </Link>
            <button
              type="button"
              onClick={openSuggestion}
              className="flex items-center gap-1 text-xs text-gray-400 transition-colors hover:text-primary md:text-sm"
            >
              <i className="ri-lightbulb-line" /> Sugerencias
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
