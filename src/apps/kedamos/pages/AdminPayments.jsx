import { useEffect, useState } from "react";
import {
  addPaymentMethod,
  deletePaymentMethod,
  getPaymentMethods,
  updatePaymentMethod,
} from "@/lib/siteApi";
import BackButton from "@/components/layout/BackButton";

const TYPES = [
  { value: "en_mano", label: "En mano" },
  { value: "bizum", label: "Bizum" },
  { value: "transferencia", label: "Transferencia" },
  { value: "otro", label: "Otro" },
];

const empty = { name: "", type: "en_mano", active: true };

export default function AdminPayments() {
  const [methods, setMethods] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = () => getPaymentMethods().then(setMethods).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const flash = (m) => {
    setMessage(m);
    setError("");
    setTimeout(() => setMessage(""), 4000);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editId) {
        await updatePaymentMethod(editId, form);
        flash("Método actualizado.");
      } else {
        await addPaymentMethod({ ...form, position: methods.length });
        flash("Método añadido.");
      }
      setForm(empty);
      setEditId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (m) => {
    setEditId(m.id);
    setForm({ name: m.name, type: m.type || "otro", active: m.active });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("¿Eliminar este método de pago?")) return;
    try {
      await deletePaymentMethod(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Métodos de pago</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Configura los <b>tipos</b> de pago disponibles (en mano, Bizum, transferencia…). Los <b>datos concretos</b>
        (teléfono de Bizum, IBAN, instrucciones) los añade cada persona al crear su evento o su venta de lotería, porque
        son datos suyos y privados.
      </p>
      {message && <p className="mb-4 rounded bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{message}</p>}
      {error && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p>}

      <form onSubmit={onSubmit} className="card mb-6 grid gap-3 p-6 sm:grid-cols-2">
        <input className="input" placeholder="Nombre (p. ej. Bizum)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 sm:col-span-2">
          <input type="checkbox" className="h-4 w-4" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          Activo (disponible para nuevos eventos)
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" className="btn btn-success">{editId ? "Guardar" : "Añadir método"}</button>
          {editId && (
            <button type="button" className="btn btn-outline" onClick={() => { setEditId(null); setForm(empty); }}>Cancelar</button>
          )}
        </div>
      </form>

      <div className="card divide-y divide-gray-100 dark:divide-gray-700">
        {methods.map((m) => (
          <div key={m.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="break-words font-medium text-gray-800 dark:text-gray-100">
                {m.name} {!m.active && <span className="ml-1 text-xs text-gray-400">(inactivo)</span>}
              </p>
              <p className="text-xs text-gray-400">{TYPES.find((t) => t.value === m.type)?.label || m.type}</p>
            </div>
            <div className="flex shrink-0 gap-2 self-end sm:self-auto">
              <button
                className="btn btn-outline btn-compact"
                title="Editar método de pago"
                aria-label="Editar método de pago"
                onClick={() => handleEdit(m)}
              >
                <i className="ri-edit-line" aria-hidden="true" />
                <span className="hidden md:inline">Editar</span>
              </button>
              <button
                className="btn btn-danger btn-compact"
                title="Borrar método de pago"
                aria-label="Borrar método de pago"
                onClick={() => handleDelete(m.id)}
              >
                <i className="ri-delete-bin-line" aria-hidden="true" />
                <span className="hidden md:inline">Borrar</span>
              </button>
            </div>
          </div>
        ))}
        {methods.length === 0 && <p className="p-4 text-sm text-gray-400">No hay métodos.</p>}
      </div>
    </div>
  );
}
