import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/authContext";
import { useSuggestion } from "@/lib/suggestionContext";
import AppKedamos from "@/components/AppKedamos";
import ThemeToggle from "@/components/ThemeToggle";
import { SOCIAL } from "@/lib/social";

const MOBILE_PRIMARY = [
  { to: "/", label: "Inicio" },
  { to: "/eventos", label: "Eventos" },
  { to: "/calendario", label: "Calendario" },
  { to: "/historia", label: "Historia" },
  { to: "/ayuda", label: "Ayuda" },
];
const MOBILE_SECONDARY = [
  { to: "/galeria", label: "Galería" },
  { to: "/mapa", label: "Mapa" },
  { to: "/#informacion", label: "Información" },
  { to: "/#actividades", label: "Qué hacer" },
  { to: "/comunidad", label: "Comunidad" },
  { to: "/loteria", label: "Lotería" },
  { to: "/historia", label: "Archivos históricos" },
  { to: "/historia/indice", label: "Índice histórico" },
];

const PUEBLO = [
  { to: "/#destacados", label: "Destacados" },
  { to: "/calendario", label: "Calendario" },
  { to: "/#informacion", label: "Información" },
  { to: "/historia", label: "Archivos históricos" },
  { to: "/#actividades", label: "Qué hacer" },
];

const linkCls = "px-3 py-2 text-sm font-medium text-white/90 transition-colors hover:text-primary-light";

export default function Header() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { openSuggestion } = useSuggestion();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [easyMode, setEasyMode] = useState(() => {
    try {
      return localStorage.getItem("easyMode") === "1";
    } catch {
      return false;
    }
  });

  // Bloquea el scroll del body mientras el menú móvil está abierto, para que
  // no se desplace la página de debajo (el propio menú tiene su scroll).
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const handleSignOut = async () => {
    await signOut();
    setOpen(false);
    navigate("/");
  };

  const dropdownItem = "block px-4 py-2 text-sm text-white/90 hover:bg-white/10";

  return (
    <header className="navbar-villa sticky top-0 z-50 text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
        <Link to="/" className="flex items-center gap-2">
          <img src="/escudo.png" alt="Escudo de Ciria" className="h-12 w-auto align-middle" />
          <span className="font-pacifico whitespace-nowrap text-2xl md:text-3xl">Villa de Ciria</span>
        </Link>

        {/* Navegación de escritorio */}
        <nav className="hidden items-center space-x-1 min-[1360px]:flex">
          <div className="group relative">
            <button className={`${linkCls} inline-flex items-center gap-1`}>
              El pueblo <i className="ri-arrow-down-s-line" />
            </button>
            <div className="invisible absolute left-0 mt-1 w-44 rounded-lg bg-gray-900/95 py-2 opacity-0 shadow-xl backdrop-blur transition-all group-hover:visible group-hover:opacity-100">
              {PUEBLO.map((n) => (
                <Link key={n.to} to={n.to} className={dropdownItem}>{n.label}</Link>
              ))}
            </div>
          </div>

          <Link to="/galeria" className={linkCls}>Galería</Link>
          <Link to="/mapa" className={linkCls}>Mapa</Link>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("open-ai-assistant"))}
            className={`${linkCls} inline-flex items-center gap-1`}
          >
            <i className="ri-chat-3-line" /> Asistente
          </button>

          <div className="group relative">
            <button className={`${linkCls} inline-flex items-center gap-1`}>
              Comunidad <i className="ri-arrow-down-s-line" />
            </button>
            <div className="invisible absolute left-0 mt-1 w-52 rounded-lg bg-gray-900/95 py-2 opacity-0 shadow-xl backdrop-blur transition-all group-hover:visible group-hover:opacity-100">
              <Link to="/comunidad" className={dropdownItem}><i className="ri-whatsapp-line mr-1" /> Grupos de WhatsApp</Link>
              <Link to="/loteria" className={dropdownItem}><i className="ri-gift-line mr-1" /> Lotería</Link>
              <button type="button" onClick={openSuggestion} className={`${dropdownItem} w-full text-left`}><i className="ri-lightbulb-line mr-1" /> Sugerencias</button>
              <div className="my-1 border-t border-white/10" />
              <p className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-white/40">Redes sociales</p>
              {SOCIAL.map((s) => (
                <a key={s.href} href={s.href} target="_blank" rel="noopener" className={dropdownItem}>
                  <i className={`${s.icon} mr-1`} /> {s.label}
                </a>
              ))}
            </div>
          </div>

          <Link
            to="/eventos"
            className="ml-2 inline-flex items-center rounded-full border border-primary-light/50 bg-primary/20 px-3 py-1 backdrop-blur transition-colors hover:bg-primary/30"
          >
            <AppKedamos className="text-lg" />
          </Link>
        </nav>

        {/* Cuenta */}
        <div className="hidden items-center gap-2 min-[1360px]:flex">
          <ThemeToggle />
          {user ? (
            <div className="group relative">
              <button className="inline-flex items-center gap-2 rounded-button px-3 py-2 text-sm text-white/90 hover:text-primary-light" type="button">
                <i className="ri-user-3-line" /> {profile?.name || user.email}
                <i className="ri-arrow-down-s-line" />
              </button>
              <div className="invisible absolute right-0 mt-1 w-56 rounded-lg bg-gray-900/95 py-2 opacity-0 shadow-xl backdrop-blur transition-all group-hover:visible group-hover:opacity-100">
                {isAdmin && (
                  <>
                    <p className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-white/40">Administración</p>
                    <Link to="/admin" className={dropdownItem}>
                      <i className="ri-dashboard-line mr-1" /> Panel de control
                    </Link>
                    <div className="my-1 border-t border-white/10" />
                  </>
                )}
                <p className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-white/40">Mi usuario</p>
                <Link to="/eventos/nuevo" className={dropdownItem}>Crear evento</Link>
                <Link to="/mis-reservas" className={dropdownItem}>Mis reservas</Link>
                <Link to="/mis-loterias" className={dropdownItem}>Mis loterías</Link>
                <Link to="/perfil" className={dropdownItem}>Mi perfil</Link>

                <div className="my-1 border-t border-white/10" />
                <button onClick={handleSignOut} className="block w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-white/10">
                  Salir
                </button>
              </div>
            </div>
          ) : (
            <>
              <Link to="/registro" className="rounded-button border border-white/40 px-3 py-2 text-sm text-white hover:bg-white/10">Registrarse</Link>
              <Link to="/login" className="rounded-button bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-dark">Entrar</Link>
            </>
          )}
          <Link
            to="/ayuda"
            className="inline-flex items-center gap-1 rounded-button border border-white/30 px-3 py-2 text-sm text-white/90 hover:bg-white/10"
          >
            <i className="ri-question-line" /> Ayuda
          </Link>
        </div>

        <button className="text-2xl text-white min-[1360px]:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menú">
          <i className={open ? "ri-close-line" : "ri-menu-line"} />
        </button>
      </div>

      {/* Menú móvil */}
      {open && (
        <div data-testid="mobile-menu" className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain bg-gray-900/95 backdrop-blur min-[1360px]:hidden">
          <nav className="flex flex-col px-6 py-2">
            <div className="flex items-center justify-between border-b border-white/10 py-2">
              <span className="text-sm text-white/60">Modo oscuro</span>
              <ThemeToggle />
            </div>
            <div className="flex items-center justify-between border-b border-white/10 py-2">
              <span className="text-sm text-white/60">Modo fácil (letra grande)</span>
              <button
                type="button"
                onClick={() => {
                  const on = !easyMode;
                  setEasyMode(on);
                  document.documentElement.classList.toggle("easy-mode", on);
                  try { localStorage.setItem("easyMode", on ? "1" : "0"); } catch {}
                }}
                className="rounded-full bg-white/10 px-3 py-1 text-xs text-white"
              >
                {easyMode ? "Activado" : "Desactivado"}
              </button>
            </div>
            {MOBILE_PRIMARY.map((n) => (
              <Link key={n.to} to={n.to} className="border-b border-white/10 py-4 text-lg font-medium text-white" onClick={() => setOpen(false)}>
                {n.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => { window.dispatchEvent(new Event("open-ai-assistant")); setOpen(false); }}
              className="border-b border-white/10 py-4 text-lg font-medium text-white text-left"
            >
              <i className="ri-chat-3-line mr-2" /> Asistente
            </button>
            <details className="border-b border-white/10 py-2">
              <summary className="cursor-pointer py-2 text-sm font-semibold text-white/70">Más opciones</summary>
              <div className="flex flex-col pl-4">
                {MOBILE_SECONDARY.map((n) => (
                  <Link key={n.to} to={n.to} className="py-2 text-white/90" onClick={() => setOpen(false)}>
                    {n.label}
                  </Link>
                ))}
              </div>
            </details>
            <Link to="/eventos" className="border-b border-white/10 py-3 text-white" onClick={() => setOpen(false)}>
              <AppKedamos className="text-xl" />
            </Link>

            <div className="border-b border-white/10 py-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/40">Redes sociales</p>
              <div className="flex gap-3">
                {SOCIAL.map((s) => (
                  <a
                    key={s.href}
                    href={s.href}
                    target="_blank"
                    rel="noopener"
                    aria-label={s.label}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg text-white hover:bg-primary"
                  >
                    <i className={s.icon} />
                  </a>
                ))}
              </div>
            </div>

            <div className="pt-3">
              {user ? (
                <>
                  {isAdmin && (
                    <>
                      <p className="px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-white/40">Administración</p>
                      <Link to="/admin" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>
                        <i className="ri-dashboard-line mr-1" /> Panel de control
                      </Link>
                      <div className="my-2 border-t border-white/10" />
                    </>
                  )}
                  <p className="px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-white/40">Mi usuario</p>
                  <Link to="/eventos/nuevo" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Crear evento</Link>
                  <Link to="/mis-reservas" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Mis reservas</Link>
                  <Link to="/mis-loterias" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Mis loterías</Link>
                  <Link to="/perfil" className="block py-2 text-sm text-white/90" onClick={() => setOpen(false)}>Mi perfil</Link>
                  <div className="my-2 border-t border-white/10" />
                  <button onClick={handleSignOut} className="block py-2 text-sm text-red-400">Salir</button>
                </>
              ) : (
                <div className="flex gap-2 py-2">
                  <Link to="/registro" className="flex-1 rounded-button border border-white/40 px-3 py-2 text-center text-sm text-white" onClick={() => setOpen(false)}>Registrarse</Link>
                  <Link to="/login" className="flex-1 rounded-button bg-primary px-3 py-2 text-center text-sm text-white" onClick={() => setOpen(false)}>Entrar</Link>
                </div>
              )}
              <Link to="/ayuda" className="mt-2 flex items-center justify-center gap-1 rounded-button border border-white/30 py-2 text-sm text-white/90" onClick={() => setOpen(false)}>
                <i className="ri-question-line" /> Ayuda
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
