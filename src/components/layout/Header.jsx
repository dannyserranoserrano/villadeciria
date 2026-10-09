import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/authContext";

const navLink = ({ isActive }) =>
  `px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? "text-primary-light" : "text-white/90 hover:text-primary-light"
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
    <header className="navbar-villa sticky top-0 z-50 text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
        <Link to="/" className="flex items-center gap-2">
          <img src="/escudo.png" alt="Escudo de Ciria" className="h-12 w-auto align-middle" />
          <span className="font-pacifico text-3xl">Villa de Ciria</span>
        </Link>

        <nav className="hidden items-center space-x-2 lg:flex">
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
            <div className="group relative">
              <button className="inline-flex items-center gap-2 rounded-button px-3 py-2 text-sm text-white/90 hover:text-primary-light" type="button">
                <i className="ri-user-3-line" /> {profile?.name || user.email}
                <i className="ri-arrow-down-s-line" />
              </button>
              <div className="invisible absolute right-0 mt-1 w-52 rounded-lg bg-gray-900/95 py-2 opacity-0 shadow-xl backdrop-blur transition-all group-hover:visible group-hover:opacity-100">
                <Link to="/eventos/nuevo" className="block px-4 py-2 text-sm text-white/90 hover:bg-white/10">Crear evento</Link>
                <Link to="/mis-reservas" className="block px-4 py-2 text-sm text-white/90 hover:bg-white/10">Mis reservas</Link>
                <Link to="/perfil" className="block px-4 py-2 text-sm text-white/90 hover:bg-white/10">Mi perfil</Link>
                {isAdmin && (
                  <>
                    <Link to="/admin/actividades" className="block px-4 py-2 text-sm text-white/90 hover:bg-white/10">Actividades (admin)</Link>
                    <Link to="/admin/usuarios" className="block px-4 py-2 text-sm text-white/90 hover:bg-white/10">Usuarios (admin)</Link>
                    <Link to="/admin/galeria" className="block px-4 py-2 text-sm text-white/90 hover:bg-white/10">Galería (admin)</Link>
                  </>
                )}
                <button onClick={handleSignOut} className="block w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-white/10">Salir</button>
              </div>
            </div>
          ) : (
            <>
              <Link to="/registro" className="rounded-button border border-white/40 px-3 py-2 text-sm text-white hover:bg-white/10">Registrarse</Link>
              <Link to="/login" className="rounded-button bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-dark">Entrar</Link>
            </>
          )}
        </div>

        <button
          className="text-2xl text-white lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menú"
        >
          <i className={open ? "ri-close-line" : "ri-menu-line"} />
        </button>
      </div>

      {open && (
        <div className="bg-gray-900/95 backdrop-blur lg:hidden">
          <nav className="flex flex-col px-6 py-2">
            {WEB_NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="border-b border-white/10 py-3 text-white" onClick={() => setOpen(false)}>
                {n.label}
              </NavLink>
            ))}
            <NavLink to="/eventos" className="border-b border-white/10 py-3 text-white" onClick={() => setOpen(false)}>Kedamos</NavLink>

            <div className="pt-3">
              {user ? (
                <>
                  <p className="py-1 text-sm font-medium text-white">{profile?.name || user.email}</p>
                  <Link to="/eventos/nuevo" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Crear evento</Link>
                  <Link to="/mis-reservas" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Mis reservas</Link>
                  <Link to="/perfil" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Mi perfil</Link>
                  {isAdmin && (
                    <>
                      <Link to="/admin/actividades" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Actividades (admin)</Link>
                      <Link to="/admin/usuarios" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Usuarios (admin)</Link>
                      <Link to="/admin/galeria" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Galería (admin)</Link>
                    </>
                  )}
                  <button onClick={handleSignOut} className="block py-2 text-sm text-red-400">Salir</button>
                </>
              ) : (
                <div className="flex gap-2 py-2">
                  <Link to="/registro" className="flex-1 rounded-button border border-white/40 px-3 py-2 text-center text-sm text-white" onClick={() => setOpen(false)}>Registrarse</Link>
                  <Link to="/login" className="flex-1 rounded-button bg-primary px-3 py-2 text-center text-sm text-white" onClick={() => setOpen(false)}>Entrar</Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
