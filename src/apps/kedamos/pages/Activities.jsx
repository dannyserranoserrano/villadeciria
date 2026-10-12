import { useEffect, useState } from "react";
import {
  createActivity,
  deleteActivity,
  listActivities,
  listEvents,
  updateActivity,
} from "@/lib/api";

export default function Activities() {
  const [activities, setActivities] = useState([]);
  const [form, setForm] = useState({ name: "", pay: "Gratis" });
  const [error, setError] = useState("");

  const load = () => listActivities().then(setActivities).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await createActivity(form);
      setForm({ name: "", pay: "Gratis" });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id, name) => {
    setError("");
    try {
      // No se puede borrar una actividad que esté en uso por eventos.
      const events = await listEvents({});
      const used = events.filter((e) => e.activity_id === id).length;
      if (used > 0) {
        setError(`No se puede borrar "${name}": está en uso por ${used} evento(s). Reasigna esos eventos a otra actividad primero.`);
        return;
      }
      if (!window.confirm(`¿Borrar la actividad "${name}"?`)) return;
      await deleteActivity(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const togglePay = async (a) => {
    try {
      await updateActivity(a.id, { name: a.name, pay: a.pay === "Gratis" ? "Pago" : "Gratis" });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl">Actividades</h1>

      <form onSubmit={handleCreate} className="card mb-6 flex flex-wrap items-end gap-3 p-5">
        <div className="flex-1">
          <label className="label" htmlFor="name">Nueva actividad</label>
          <input
            id="name"
            className="input"
            placeholder="Ruta senderista, comida popular…"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="pay">Tipo</label>
          <select
            id="pay"
            className="input"
            value={form.pay}
            onChange={(e) => setForm({ ...form, pay: e.target.value })}
          >
            <option value="Gratis">Gratis</option>
            <option value="Pago">Pago</option>
          </select>
        </div>
        <button type="submit" className="btn btn-success">Añadir</button>
      </form>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="card divide-y divide-gray-100">
        {activities.map((a) => (
          <div key={a.id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium text-gray-800 dark:text-gray-100">{a.name}</p>
              <button
                type="button"
                onClick={() => togglePay(a)}
                className={`mt-1 rounded-full px-2 py-0.5 text-xs ${
                  a.pay === "Gratis" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                }`}
              >
                {a.pay}
              </button>
            </div>
            <button type="button" onClick={() => handleDelete(a.id, a.name)} className="btn btn-danger">
              Borrar
            </button>
          </div>
        ))}
        {activities.length === 0 && (
          <p className="p-4 text-sm text-gray-400">No hay actividades todavía.</p>
        )}
      </div>
    </div>
  );
}
