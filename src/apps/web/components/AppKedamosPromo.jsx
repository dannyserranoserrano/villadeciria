import { Link } from "react-router-dom";
import { useAuth } from "@/lib/authContext";
import AppKedamos from "@/components/AppKedamos";

export default function AppKedamosPromo({ eventsCount = 0 }) {
  const { user } = useAuth();

  return (
    <section id="appkedamos" className="py-10">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center justify-between gap-6 overflow-hidden rounded-2xl bg-gradient-to-r from-primary to-blue-700 p-6 text-center text-white shadow-lg md:flex-row md:p-8 md:text-left">
          <div className="flex items-center gap-4">
            <span className="hidden h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-white/15 sm:flex">
              <i className="ri-calendar-event-line text-2xl" />
            </span>
            <div>
              <AppKedamos className="text-3xl md:text-4xl" />
              <p className="mt-1 max-w-xl text-sm text-white/90 md:text-base">
                Crea planes, apúntate en un clic y no te pierdas nada del pueblo.
              </p>
              {eventsCount > 0 && (
                <Link
                  to="/eventos"
                  title="Ver todos los eventos"
                  className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 text-lg font-bold text-white shadow-sm transition-colors hover:bg-white/30"
                >
                  <i className="ri-calendar-check-line" />
                  {eventsCount} evento{eventsCount !== 1 ? "s" : ""} próximos
                  <i className="ri-arrow-right-line text-base" />
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-shrink-0 flex-wrap justify-center gap-3">
            <Link
              to={user ? "/eventos" : "/login"}
              className="rounded-button bg-white px-5 py-2.5 font-semibold text-primary shadow transition-transform hover:-translate-y-0.5"
            >
              {user ? "Abrir AppKedamos" : "Entrar"} <i className="ri-arrow-right-line" />
            </Link>
            {!user && (
              <Link
                to="/registro"
                className="rounded-button border border-white/60 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-white/10"
              >
                Crear cuenta
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
