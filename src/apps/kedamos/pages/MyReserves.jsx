import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteReserve, listMyReserves } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { formatDate, formatPrice } from "@/lib/format";
import BackButton from "@/components/layout/BackButton";

export default function MyReserves() {
  const { user } = useAuth();
  const [reserves, setReserves] = useState([]);
  const [error, setError] = useState("");

  const load = () => listMyReserves(user.id).then(setReserves).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async (id) => {
    if (!window.confirm("¿Cancelar tu inscripción a este evento?")) return;
    try {
      await deleteReserve(id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton />
      <h1 className="mb-6 text-3xl">Mis reservas</h1>
      {error && <p className="text-red-600">{error}</p>}
      {reserves.length === 0 && <p className="text-gray-400">No estás inscrito en ningún evento.</p>}
      <div className="space-y-3">
        {reserves.map((r) => (
          <div key={r.id} className="card flex items-center justify-between p-4">
            <div>
              <Link to={`/eventos/${r.event_id}`} className="font-medium text-gray-800 hover:text-primary dark:text-gray-100">
                {r.events?.name ?? "Evento"}
              </Link>
              <p className="text-sm text-gray-500 dark:text-gray-400">{formatDate(r.events?.date_activity)}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{formatPrice(r.events?.price)}</p>
              {Array.isArray(r.guests) && r.guests.length > 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  <i className="ri-group-line" /> Acompañantes ({r.guests.length}): {r.guests.join(", ")}
                </p>
              )}
            </div>
            <button type="button" onClick={() => handleDelete(r.id)} className="btn btn-danger">
              Cancelar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
