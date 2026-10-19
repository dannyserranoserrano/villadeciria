import { useEffect, useState } from "react";
import {
  createActivity,
  deleteActivity,
  listActivities,
  listEvents,
  updateActivity,
} from "@/lib/api";
import { SITE_ICONS } from "@/apps/web/config";
import useFlash from "@/lib/useFlash";
import Flash from "@/components/admin/Flash";
import BackButton from "@/components/layout/BackButton";
import IconPicker from "@/components/admin/IconPicker";

const DEFAULT_ICON = "ri-calendar-event-line";

export default function Activities() {
  const [activities, setActivities] = useState([]);
  const [form, setForm] = useState({ name: "", pay: "Gratis", icon: DEFAULT_ICON });
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editPay, setEditPay] = useState("Gratis");
  const [editIcon, setEditIcon] = useState(DEFAULT_ICON);
  const { msg, error, setMsg, setError } = useFlash();

  const load = () => listActivities().then(setActivities).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await createActivity(form);
      setForm({ name: "", pay: "Gratis", icon: DEFAULT_ICON });
      setMsg("Tipo de actividad añadido.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id, name) => {
    setError("");
    setMsg("");
    try {
      // No se puede borrar una actividad que esté en uso por eventos.
      const events = await listEvents({});
      const used = events.filter((e) => e.activity_id === id).length;
      if (used > 0) {
        setError(`No se puede borrar "${name}": está en uso por ${used} evento(s). Reasigna esos eventos a otra actividad primero.`);
        return;
      }
      if (!window.confirm(`¿Borrar el tipo de actividad "${name}"?`)) return;
      await deleteActivity(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const togglePay = async (a) => {
    try {
      await updateActivity(a.id, { name: a.name, pay: a.pay === "Gratis" ? "Pago" : "Gratis", icon: a.icon });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (a) => {
    setEditId(a.id);
    setEditName(a.name);
    setEditPay(a.pay || "Gratis");
    setEditIcon(a.icon || DEFAULT_ICON);
    setError("");
    setMsg("");
  };

  const saveEdit = async (a) => {
    if (!editName.trim()) return setError("El nombre no puede estar vacío.");
    setError("");
    setMsg("");
    try {
      await updateActivity(a.id, { name: editName.trim(), pay: editPay, icon: editIcon });
      setEditId(null);
      setMsg("Tipo de actividad actualizado.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Tipos de Actividades</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Elige el nombre, si es gratis o de pago y un icono representativo.
      </p>

      <form onSubmit={handleCreate} className="card mb-6 space-y-3 p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[12rem] flex-1">
            <label className="label" htmlFor="name">Nuevo tipo de actividad</label>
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
        </div>
        <div>
          <label className="label">Icono</label>
          <IconPicker icons={SITE_ICONS} value={form.icon} onChange={(icon) => setForm({ ...form, icon })} />
        </div>
        <button type="submit" className="btn btn-success">Añadir</button>
      </form>

      <Flash msg={msg} error={error} className="mb-4" />

      <div className="card divide-y divide-gray-100 dark:divide-gray-800">
        {activities.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            {editId === a.id ? (
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <input className="input flex-1" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <select className="input w-auto" value={editPay} onChange={(e) => setEditPay(e.target.value)}>
                    <option value="Gratis">Gratis</option>
                    <option value="Pago">Pago</option>
                  </select>
                </div>
                <IconPicker icons={SITE_ICONS} value={editIcon} onChange={setEditIcon} />
                <div className="flex gap-2">
                  <button type="button" className="btn btn-primary" onClick={() => saveEdit(a)}>
                    <i className="ri-save-line" /> Guardar
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => setEditId(null)}>Cancelar</button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex min-w-0 items-center gap-3">
                  <i className={`${a.icon || DEFAULT_ICON} shrink-0 text-2xl text-primary`} />
                  <div className="min-w-0">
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
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => startEdit(a)} className="btn btn-outline">
                    <i className="ri-edit-line" /> Editar
                  </button>
                  <button type="button" onClick={() => handleDelete(a.id, a.name)} className="btn btn-danger">Borrar</button>
                </div>
              </>
            )}
          </div>
        ))}
        {activities.length === 0 && (
          <p className="p-4 text-sm text-gray-400">No hay tipos de actividad todavía.</p>
        )}
      </div>
    </div>
  );
}
