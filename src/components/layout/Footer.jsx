import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-16 bg-gray-900 text-gray-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <img src="/escudo.png" alt="" className="h-10 w-auto" />
            <span className="font-heading text-2xl text-white">Villa de Ciria</span>
          </div>
          <p className="mt-4 text-sm text-gray-400">
            Web informativa y de participación del municipio de Ciria (Soria).
          </p>
        </div>

        <div>
          <h3 className="mb-3 text-lg text-white">Enlaces</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/galeria" className="hover:text-primary">Galería</Link></li>
            <li><Link to="/mapa" className="hover:text-primary">Mapa</Link></li>
            <li><Link to="/informacion" className="hover:text-primary">Información</Link></li>
            <li><Link to="/actividades" className="hover:text-primary">Actividades</Link></li>
            <li><Link to="/eventos" className="hover:text-primary">Kedamos (eventos)</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-lg text-white">Legal</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/legal/privacidad" className="hover:text-primary">Política de Privacidad</Link></li>
            <li><Link to="/legal/terminos" className="hover:text-primary">Términos y Condiciones</Link></li>
            <li><Link to="/legal/aviso" className="hover:text-primary">Aviso Legal</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} Villa de Ciria · Kedamos
      </div>
    </footer>
  );
}
