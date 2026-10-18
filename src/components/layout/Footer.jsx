import { Link } from "react-router-dom";
import { SOCIAL } from "@/lib/social";
import { useSuggestion } from "@/lib/suggestionContext";

const QUICK = [
  { to: "/#destacados", label: "Destacados" },
  { to: "/#galeria", label: "Galería" },
  { to: "/#mapa", label: "Mapa" },
  { to: "/calendario", label: "Calendario" },
  { to: "/ayuda", label: "Ayuda" },
  { to: "/#informacion", label: "Información" },
  { to: "/#servicios", label: "Servicios" },
  { to: "/#actividades", label: "Actividades" },
  { to: "/comunidad", label: "Comunidad" },
];

export default function Footer() {
  const { openSuggestion } = useSuggestion();
  return (
    <footer className="bg-gray-900 py-6 text-white md:py-10">
      <div className="container mx-auto px-4 py-2 md:py-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Marca (visible en móvil; descripción y enlaces solo en escritorio) */}
          <div className="text-center md:text-left">
            <Link to="/" className="font-pacifico mb-3 block text-2xl">
              Villa de Ciria
            </Link>
            <p className="mb-3 hidden text-gray-300 md:block">
              Un rincón con encanto en la provincia de Soria que te invita a descubrir su historia, naturaleza y
              tradiciones.
            </p>
            <div className="flex justify-center space-x-4 md:justify-start">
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

          <div className="hidden md:block">
            <h3 className="mb-3 text-lg font-bold">Enlaces Rápidos</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              {QUICK.map((q) => (
                <Link key={q.to} to={q.to} className="text-gray-300 transition-colors hover:text-primary">
                  {q.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={openSuggestion}
                className="flex items-center gap-1 text-left text-gray-300 transition-colors hover:text-primary"
              >
                <i className="ri-lightbulb-line" /> Sugerencias
              </button>
            </div>
          </div>

          <div className="hidden md:block">
            <h3 className="mb-3 text-lg font-bold">Información</h3>
            <ul className="space-y-1">
              <li className="flex items-start">
                <span className="mr-3 mt-1 flex h-5 w-5 items-center justify-center">
                  <i className="ri-map-pin-line" />
                </span>
                <span className="text-gray-300">Ciria, 42138 Soria</span>
              </li>
              <li className="flex items-center">
                <span className="mr-3 flex h-5 w-5 items-center justify-center">
                  <i className="ri-mail-line" />
                </span>
                <span className="text-gray-300">
                  <a href="mailto:villadeciria@gmail.com" className="hover:text-white">
                    villadeciria@gmail.com
                  </a>
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between border-t border-gray-700 pt-4 text-center md:mt-8 md:flex-row md:text-left">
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
