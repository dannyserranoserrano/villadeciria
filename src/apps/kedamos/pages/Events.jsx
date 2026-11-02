import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listEvents } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { formatDate, formatPrice } from "@/lib/format";
import { spainParts } from "@/lib/dates";
import AppKedamos from "@/components/AppKedamos";
import BackButton from "@/components/layout/BackButton";

export default function Events() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listEvents()
      .then(setEvents)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const now = new Date();
  const upcoming = events.filter((e) => new Date(e.date_activity) >= now);
  const past = events.filter((e) => new Date(e.date_activity) < now).reverse();

  const renderList = (list) => (
    <div className="space-y-3">
      {list.map((ev) => {
        const sp = spainParts(ev.date_activity) || { month: new Date(ev.date_activity).getMonth() + 1, day: new Date(ev.date_activity).getDate() };
        const monthShort = new Date(2020, sp.month - 1, 1).toLocaleDateString("es-ES", { month: "short" }).replace(".", "");
        return (
          <Link
            key={ev.id}
            to={`/eventos/${ev.id}`}
            className="card flex items-center gap-4 p-4 transition-shadow hover:shadow-lg"
          >
            <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary-dark-dark">
              <span className="text-[11px] font-medium uppercase leading-none">
                {monthShort}
              </span>
              <span className="text-2xl font-bold leading-tight">{sp.day}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-primary">
                {ev.activities?.icon && <i className={`${ev.activities.icon} mr-1`} />}
                {ev.activities?.name ?? "Actividad"}
              </p>
              <h3 className="mt-0.5 flex items-center gap-2 truncate text-lg">
                {ev.icon && <i className={`${ev.icon} text-primary`} />} {ev.name}
              </h3>
              <p className="mt-1 truncate text-sm text-gray-500 dark:text-gray-500">
                {formatDate(ev.date_activity)} · {ev.profiles?.name ?? "Usuario eliminado"}
              </p>
            </div>
            <div className="hidden shrink-0 text-right sm:block">
              <p className="font-semibold text-gray-800 dark:text-gray-100">{formatPrice(ev.price)}</p>
              {ev.signup_enabled === false && <span className="text-xs text-gray-500">Informativa</span>}
            </div>
            <i className="ri-arrow-right-s-line shrink-0 text-2xl text-gray-300" />
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <BackButton />
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1>
            <AppKedamos className="text-4xl md:text-5xl" />
          </h1>
          <p className="mt-1 text-gray-600 dark:text-gray-500">Eventos y quedadas de Villa de Ciria</p>
        </div>
        {user && (
          <Link to="/eventos/nuevo" className="btn btn-primary">
            + Nuevo evento
          </Link>
        )}
      </div>

      {loading && <p className="text-gray-500">Cargando eventos…</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <>
          <h2 className="mb-3 text-xl">Próximos</h2>
          {upcoming.length ? renderList(upcoming) : <p className="text-gray-500">No hay eventos próximos.</p>}

          {past.length > 0 && (
            <>
              <h2 className="mb-3 mt-10 text-xl text-gray-500">Eventos pasados</h2>
              <div className="opacity-70">{renderList(past)}</div>
            </>
          )}
        </>
      )}
    </div>
  );
}
