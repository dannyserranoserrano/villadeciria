import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createReserve,
  deleteEvent,
  getEvent,
  listReservesForEvent,
} from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { formatDate, formatPrice } from "@/lib/format";

export default function EventDetail() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [event, setEvent] = useState(null);
  const [reserves, setReserves] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [ev, rs] = await Promise.all([
        getEvent(eventId),
        listReservesForEvent(eventId).catch(() => []),
      ]);
      setEvent(ev);
      setReserves(rs);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const isReserved = Boolean(user && reserves.some((r) => r.user_id === user.id));
  const canManage = isAdmin || (user && event?.user_create_id === user.id);

  const handleReserve = async () => {
    setError("");
    setMessage("");
    try {
      await createReserve(eventId, user.id);
      setMessage("¡Te has inscrito! Nos vemos allí.");
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("¿Seguro que quieres borrar este evento?")) return;
    try {
      await deleteEvent(eventId);
      navigate("/eventos");
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading) return <p className="mx-auto max-w-3xl px-4 py-16 text-gray-400">Cargando…</p>;
  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-gray-500">Evento no encontrado.</p>
        <Link to="/eventos" className="btn btn-primary mt-4">Volver</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link to="/eventos" className="btn btn-outline">
        <i className="ri-arrow-left-line" /> Volver a eventos
      </Link>

      <div className="card mt-4 p-6">
        <p className="text-xs font-medium uppercase tracking-wide text-primary">
          {event.activities?.name} ({event.activities?.pay})
        </p>
        <h1 className="mt-1 flex items-center gap-3 text-3xl">
          {event.icon && <i className={`${event.icon} text-primary`} />} {event.name}
        </h1>
        <dl className="mt-4 grid gap-2 text-sm">
          <div className="flex gap-2">
            <dt className="w-40 font-medium text-gray-500">Fecha</dt>
            <dd>{formatDate(event.date_activity)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-40 font-medium text-gray-500">Precio</dt>
            <dd>{formatPrice(event.price)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-40 font-medium text-gray-500">Descripción</dt>
            <dd>{event.description}</dd>
          </div>
        </dl>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        {message && <p className="mt-4 text-sm text-emerald-600">{message}</p>}

        <div className="mt-6 flex flex-wrap gap-2">
          {user ? (
            isReserved ? (
              <span className="rounded-button bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                Ya estás inscrito
              </span>
            ) : (
              <button type="button" onClick={handleReserve} className="btn btn-success">
                Inscribirme
              </button>
            )
          ) : (
            <Link to="/login" className="btn btn-primary">Entra para inscribirte</Link>
          )}

          {canManage && (
            <>
              <Link to={`/eventos/${event.id}/editar`} className="btn btn-outline">Modificar</Link>
              {isAdmin && (
                <button type="button" onClick={handleDelete} className="btn btn-danger">Borrar</button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="card mt-6 p-6">
        <h2 className="mb-3 text-xl">Participantes ({reserves.length})</h2>
        {reserves.length === 0 ? (
          <p className="text-sm text-gray-400">Aún no hay inscritos.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {reserves.map((r) => (
              <li key={r.id}>
                {r.profiles?.name} {r.profiles?.surname}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
