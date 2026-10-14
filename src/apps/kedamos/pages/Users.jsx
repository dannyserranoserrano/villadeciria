import { useEffect, useState } from "react";
import { adminListUsers, adminUpdateUser, adminResetUserPassword, adminSetUserNotifications } from "@/lib/media";

const ROLES = [
  { value: 0, label: "Usuario" },
  { value: 1, label: "Administrador" },
  { value: 2, label: "Propietario" },
];

export default function Users() {
  const [users, setUsers] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = () =>
    adminListUsers()
      .then((list) => {
        setUsers(list);
        setDrafts(
          Object.fromEntries(
            list.map((u) => [u.id, { name: u.name || "", surname: u.surname || "", city: u.city || "", role: u.role }]),
          ),
        );
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const set = (id, patch) => setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }));

  const save = async (u) => {
    setMsg("");
    setError("");
    setBusy(u.id);
    try {
      await adminUpdateUser({ id: u.id, ...drafts[u.id] });
      setMsg("Guardado.");
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  const reset = async (u) => {
    if (!u.email) return setError("Este usuario no tiene correo.");
    if (!window.confirm(`¿Enviar a ${u.email} un correo para restablecer la contraseña?`)) return;
    setMsg("");
    setError("");
    try {
      await adminResetUserPassword(u.email);
      setMsg(`Correo de restablecimiento enviado a ${u.email}.`);
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleNotif = async (u, enabled) => {
    setMsg("");
    setError("");
    try {
      await adminSetUserNotifications(u.id, enabled);
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, notifications: enabled } : x)));
      setMsg(enabled ? "Notificaciones activadas." : "Notificaciones desactivadas.");
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-2 text-3xl">Usuarios</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Edita sus datos, cambia el rol, activa sus avisos o envíales un enlace para restablecer la
        contraseña.
      </p>
      {msg && <p className="mb-4 rounded bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{msg}</p>}
      {error && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p>}

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500 dark:bg-gray-700 dark:text-gray-300">
            <tr>
              <th className="p-3">Correo</th>
              <th className="p-3">Nombre</th>
              <th className="p-3">Apellidos</th>
              <th className="p-3">Ciudad</th>
              <th className="p-3">Rol</th>
              <th className="p-3">Avisos</th>
              <th className="p-3">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {users.map((u) => {
              const d = drafts[u.id] || { name: u.name, surname: u.surname, city: u.city, role: u.role };
              const isOwner = Number(u.role) === 2;
              return (
                <tr key={u.id}>
                  <td className="p-3 text-gray-600 dark:text-gray-300">{u.email || "—"}</td>
                  <td className="p-2">
                    <input className="input w-32" value={d.name} onChange={(e) => set(u.id, { name: e.target.value })} />
                  </td>
                  <td className="p-2">
                    <input className="input w-32" value={d.surname} onChange={(e) => set(u.id, { surname: e.target.value })} />
                  </td>
                  <td className="p-2">
                    <input className="input w-32" value={d.city} onChange={(e) => set(u.id, { city: e.target.value })} />
                  </td>
                  <td className="p-2">
                    {isOwner ? (
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Propietario</span>
                    ) : (
                      <select className="input w-auto" value={d.role} onChange={(e) => set(u.id, { role: Number(e.target.value) })}>
                        {ROLES.filter((r) => r.value !== 2).map((r) => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="p-3">
                    <label className="inline-flex cursor-pointer items-center gap-2">
                      <input type="checkbox" checked={u.notifications !== false} onChange={(e) => toggleNotif(u, e.target.checked)} />
                      <span className="text-xs text-gray-500 dark:text-gray-400">{u.notifications !== false ? "Sí" : "No"}</span>
                    </label>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="btn btn-outline" onClick={() => save(u)} disabled={busy === u.id}>
                        <i className="ri-save-line" /> Guardar
                      </button>
                      <button type="button" className="btn btn-outline" onClick={() => reset(u)}>
                        <i className="ri-lock-password-line" /> Reset contraseña
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {users.length === 0 && (
              <tr><td className="p-3 text-gray-400" colSpan={7}>No hay usuarios.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
