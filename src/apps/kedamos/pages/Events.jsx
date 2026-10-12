import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listEvents } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { formatDate, formatPrice } from "@/lib/format";
import AppKedamos from "@/components/AppKedamos";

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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((ev) => (
        <Link key={ev.id} to={`/eventos/${ev.id}`} className="card p-5 transition-shadow hover:shadow-lg">
          <p className="text-xs font-medium uppercase tracking-wide text-primary">
            {ev.activities?.name ?? "Actividad"}
          </p>
          <h3 className="mt-1 flex items-center gap-2 text-lg">
            {ev.icon && <i className={`${ev.icon} text-primary`} />} {ev.name}
          </h3>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{formatDate(ev.date_activity)}</p>
          <p className="mt-2 font-semibold text-gray-800 dark:text-gray-100">{formatPrice(ev.price)}</p>
          <p className="mt-1 text-xs text-gray-400">Creado por {ev.profiles?.name ?? "Usuario eliminado"}</p>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1>
            <AppKedamos className="text-4xl md:text-5xl" />
          </h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">Eventos y quedadas de Villa de Ciria</p>
        </div>
        {user && (
          <Link to="/eventos/nuevo" className="btn btn-primary">
            + Nuevo evento
          </Link>
        )}
      </div>

      {loading && <p className="text-gray-400">Cargando eventos…</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <>
          <h2 className="mb-3 text-xl">Próximos</h2>
          {upcoming.length ? renderList(upcoming) : <p className="text-gray-400">No hay eventos próximos.</p>}

          {past.length > 0 && (
            <>
              <h2 className="mb-3 mt-10 text-xl text-gray-400">Eventos pasados</h2>
              <div className="opacity-70">{renderList(past)}</div>
            </>
          )}
        </>
      )}
    </div>
  );
}
