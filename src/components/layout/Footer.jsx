import { Link } from "react-router-dom";

const SOCIAL = [
  { href: "https://www.facebook.com/profile.php?id=61579043974161", icon: "ri-facebook-fill" },
  { href: "https://x.com/VillaDeCiria", icon: "ri-twitter-x-fill" },
  { href: "https://www.instagram.com/villadeciria/", icon: "ri-instagram-fill" },
  { href: "https://www.youtube.com/@VillaDeCiria", icon: "ri-youtube-fill" },
];

const QUICK = [
  { to: "/#destacados", label: "Destacados" },
  { to: "/#galeria", label: "Galería" },
  { to: "/#mapa", label: "Mapa" },
  { to: "/#informacion", label: "Información" },
  { to: "/#servicios", label: "Servicios" },
  { to: "/#actividades", label: "Actividades" },
];

export default function Footer() {
  return (
    <footer className="bg-gray-900 py-10 text-white">
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <Link to="/" className="font-pacifico mb-3 block text-2xl">
              Villa de Ciria
            </Link>
            <p className="mb-3 text-gray-300">
              Un rincón con encanto en la provincia de Soria que te invita a descubrir su historia, naturaleza y
              tradiciones.
            </p>
            <div className="flex space-x-4">
              {SOCIAL.map((s) => (
                <a
                  key={s.icon}
                  href={s.href}
                  target="_blank"
                  rel="noopener"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-700 transition-colors hover:bg-primary"
                >
                  <i className={`${s.icon} text-white`} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-lg font-bold">Enlaces Rápidos</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              {QUICK.map((q) => (
                <Link key={q.to} to={q.to} className="text-gray-300 transition-colors hover:text-primary">
                  {q.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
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

        <div className="mt-8 flex flex-col items-center justify-between border-t border-gray-700 pt-4 md:flex-row">
          <p className="mb-4 text-sm text-gray-300 md:mb-0">© 2026 Villa de Ciria. Todos los derechos reservados.</p>
          <div className="flex space-x-4">
            <Link to="/legal/privacidad" className="text-sm text-gray-300 transition-colors hover:text-primary">
              Política de Privacidad
            </Link>
            <Link to="/legal/terminos" className="text-sm text-gray-300 transition-colors hover:text-primary">
              Términos y Condiciones
            </Link>
            <Link to="/legal/aviso" className="text-sm text-gray-300 transition-colors hover:text-primary">
              Aviso Legal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
