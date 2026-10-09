import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/authContext";

const navLink = ({ isActive }) =>
  `px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? "text-primary" : "text-gray-600 hover:text-primary"
  }`;

const WEB_NAV = [
  { to: "/", label: "Inicio", end: true },
  { to: "/galeria", label: "Galería" },
  { to: "/mapa", label: "Mapa" },
  { to: "/informacion", label: "Información" },
  { to: "/servicios", label: "Servicios" },
  { to: "/actividades", label: "Actividades" },
];

export default function Header() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    setOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <img src="/escudo.png" alt="Escudo de Ciria" className="h-10 w-auto" />
          <span className="font-heading text-2xl text-primary">Villa de Ciria</span>
        </Link>

        <nav className="hidden items-center lg:flex">
          {WEB_NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={navLink}>
              {n.label}
            </NavLink>
          ))}
          <NavLink to="/eventos" className={navLink}>
            Kedamos
          </NavLink>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <div className="relative group">
              <button className="btn btn-outline" type="button">
                <i className="ri-user-3-line" /> {profile?.name || user.email}
                <i className="ri-arrow-down-s-line" />
              </button>
              <div className="invisible absolute right-0 mt-1 w-52 rounded-lg border border-gray-100 bg-white py-2 opacity-0 shadow-lg transition-all group-hover:visible group-hover:opacity-100">
                <Link to="/eventos/nuevo" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Crear evento</Link>
                <Link to="/mis-reservas" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Mis reservas</Link>
                <Link to="/perfil" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Mi perfil</Link>
                {isAdmin && (
                  <>
                    <Link to="/admin/actividades" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Actividades (admin)</Link>
                    <Link to="/admin/usuarios" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Usuarios (admin)</Link>
                    <Link to="/admin/galeria" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Galería (admin)</Link>
                  </>
                )}
                <button onClick={handleSignOut} className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-100">Salir</button>
              </div>
            </div>
          ) : (
            <>
              <Link to="/registro" className="btn btn-outline">Registrarse</Link>
              <Link to="/login" className="btn btn-primary">Entrar</Link>
            </>
          )}
        </div>

        <button
          className="text-2xl text-gray-700 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menú"
        >
          <i className={open ? "ri-close-line" : "ri-menu-line"} />
        </button>
      </div>

      {open && (
        <div className="border-t border-gray-200 bg-white lg:hidden">
          <nav className="flex flex-col px-4 py-2">
            {WEB_NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="py-2 text-sm text-gray-700" onClick={() => setOpen(false)}>
                {n.label}
              </NavLink>
            ))}
            <NavLink to="/eventos" className="py-2 text-sm text-gray-700" onClick={() => setOpen(false)}>Kedamos</NavLink>

            <div className="mt-2 border-t border-gray-100 pt-2">
              {user ? (
                <>
                  <p className="py-1 text-sm font-medium text-gray-800">{profile?.name || user.email}</p>
                  <Link to="/eventos/nuevo" className="block py-2 text-sm text-gray-700" onClick={() => setOpen(false)}>Crear evento</Link>
                  <Link to="/mis-reservas" className="block py-2 text-sm text-gray-700" onClick={() => setOpen(false)}>Mis reservas</Link>
                  <Link to="/perfil" className="block py-2 text-sm text-gray-700" onClick={() => setOpen(false)}>Mi perfil</Link>
                  {isAdmin && (
                    <>
                      <Link to="/admin/actividades" className="block py-2 text-sm text-gray-700" onClick={() => setOpen(false)}>Actividades (admin)</Link>
                      <Link to="/admin/usuarios" className="block py-2 text-sm text-gray-700" onClick={() => setOpen(false)}>Usuarios (admin)</Link>
                      <Link to="/admin/galeria" className="block py-2 text-sm text-gray-700" onClick={() => setOpen(false)}>Galería (admin)</Link>
                    </>
                  )}
                  <button onClick={handleSignOut} className="block py-2 text-sm text-red-600">Salir</button>
                </>
              ) : (
                <div className="flex gap-2 py-2">
                  <Link to="/registro" className="btn btn-outline flex-1" onClick={() => setOpen(false)}>Registrarse</Link>
                  <Link to="/login" className="btn btn-primary flex-1" onClick={() => setOpen(false)}>Entrar</Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
