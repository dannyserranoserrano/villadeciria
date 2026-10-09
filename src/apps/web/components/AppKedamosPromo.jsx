import { Link } from "react-router-dom";
import { useAuth } from "@/lib/authContext";
import AppKedamos from "@/components/AppKedamos";

const FEATURES = [
  { icon: "ri-calendar-event-line", title: "Crea tus quedadas", text: "Organiza un plan en segundos" },
  { icon: "ri-user-add-line", title: "Apúntate en un clic", text: "Rutas, comidas, fiestas…" },
  { icon: "ri-notification-3-line", title: "No te pierdas nada", text: "Todos los planes del pueblo" },
];

export default function AppKedamosPromo({ eventsCount = 0 }) {
  const { user } = useAuth();

  return (
    <section id="appkedamos" className="py-16">
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-blue-800 px-6 py-12 text-center text-white shadow-2xl md:px-16 md:py-16">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-white/70">Nueva app del pueblo</p>
          <AppKedamos className="block text-5xl md:text-6xl" />
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/90">
            La app de quedadas de Ciria: crea planes, apúntate a los de los demás y tenlo todo en un mismo sitio.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl bg-white/10 p-5 backdrop-blur">
                <i className={`${f.icon} text-3xl text-white`} />
                <h3 className="mt-3 text-lg font-bold text-white">{f.title}</h3>
                <p className="text-sm text-white/80">{f.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              to={user ? "/eventos" : "/login"}
              className="rounded-button bg-white px-6 py-3 text-lg font-semibold text-primary shadow-lg transition-transform hover:-translate-y-0.5"
            >
              {user ? "Abrir AppKedamos" : "Entrar a AppKedamos"} <i className="ri-arrow-right-line" />
            </Link>
            {!user && (
              <Link
                to="/registro"
                className="rounded-button border border-white/60 px-6 py-3 text-lg font-semibold text-white transition-colors hover:bg-white/10"
              >
                Crear cuenta gratis
              </Link>
            )}
          </div>

          {eventsCount > 0 && (
            <p className="mt-6 text-sm text-white/80">
              <i className="ri-calendar-check-line" /> {eventsCount} evento{eventsCount !== 1 ? "s" : ""} próximos
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
