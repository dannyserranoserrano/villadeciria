import { useEffect, useState } from "react";
import { listProfiles, updateProfile } from "@/lib/api";

export default function Users() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  const load = () => listProfiles().then(setUsers).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const changeRole = async (u, role) => {
    try {
      await updateProfile(u.id, { role });
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-6 text-3xl">Usuarios</h1>
      {error && <p className="mb-4 text-red-600">{error}</p>}
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500 dark:bg-gray-700 dark:text-gray-300">
            <tr>
              <th className="p-3">Nombre</th>
              <th className="p-3">Ciudad</th>
              <th className="p-3">Rol</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3">{u.name} {u.surname}</td>
                <td className="p-3 text-gray-500 dark:text-gray-400">{u.city}</td>
                <td className="p-3">
                  {u.role === 2 ? (
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Propietario</span>
                  ) : (
                    <select
                      className="input w-auto"
                      value={u.role}
                      onChange={(e) => changeRole(u, Number(e.target.value))}
                    >
                      <option value={0}>Usuario</option>
                      <option value={1}>Administrador</option>
                      <option value={2}>Propietario</option>
                    </select>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td className="p-3 text-gray-400" colSpan={3}>No hay usuarios.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
