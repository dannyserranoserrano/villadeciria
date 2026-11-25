import { useEffect, useState } from "react";
import { adminListUsers, adminUpdateUser, adminResetUserPassword, adminSetUserNotifications } from "@/lib/media";
import useFlash from "@/lib/useFlash";
import BackButton from "@/components/layout/BackButton";

const ROLES = [
  { value: 0, label: "Usuario" },
  { value: 1, label: "Administrador" },
  { value: 2, label: "Propietario" },
];

const roleLabel = (r) => ROLES.find((x) => x.value === Number(r))?.label || "Usuario";

export default function Users() {
  const [users, setUsers] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");
  const [listOpen, setListOpen] = useState(false);
  const { msg, error, setMsg, setError } = useFlash();
  const [busy, setBusy] = useState("");
  const [openId, setOpenId] = useState(null);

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

  const saveOne = async (u) => {
    setMsg("");
    setError("");
    setBusy(u.id);
    try {
      await adminUpdateUser({ id: u.id, ...drafts[u.id] });
      setMsg("Guardado.");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  const saveAll = async () => {
    setMsg("");
    setError("");
    setBusy("all");
    let ok = 0;
    try {
      for (const u of users) {
        try {
          await adminUpdateUser({ id: u.id, ...drafts[u.id] });
          ok++;
        } catch (e) {
          setError(`${u.email || u.name}: ${e.message}`);
        }
      }
      setMsg(`Guardados: ${ok}/${users.length}.`);
      load();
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
    } catch (e) {
      setError(e.message);
    }
  };

  const term = q.trim().toLowerCase();
  const cityOf = (u) => (u.city || "").trim();
  const fullName = (u) => [u.name, u.surname].filter(Boolean).join(" ").trim() || u.email || "";
  const cmp = (a, b) => String(a).localeCompare(String(b), "es", { sensitivity: "base" });

  const cities = [...new Set(users.map(cityOf).filter(Boolean))].sort(cmp);

  const filtered = users.filter((u) => {
    if (roleFilter !== "all" && String(u.role ?? 0) !== roleFilter) return false;
    if (cityFilter !== "all" && cityOf(u) !== cityFilter) return false;
    if (!term) return true;
    return [u.name, u.surname, u.email, u.city, roleLabel(u.role)]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(term));
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "name-desc":
        return cmp(fullName(b), fullName(a)) || cmp(a.email || "", b.email || "");
      case "email-asc":
        return cmp(a.email || "", b.email || "") || cmp(fullName(a), fullName(b));
      case "email-desc":
        return cmp(b.email || "", a.email || "") || cmp(fullName(a), fullName(b));
      case "city-asc":
        return cmp(cityOf(a), cityOf(b)) || cmp(fullName(a), fullName(b));
      case "city-desc":
        return cmp(cityOf(b), cityOf(a)) || cmp(fullName(a), fullName(b));
      case "role-desc":
        return Number(b.role ?? 0) - Number(a.role ?? 0) || cmp(fullName(a), fullName(b));
      case "role-asc":
        return Number(a.role ?? 0) - Number(b.role ?? 0) || cmp(fullName(a), fullName(b));
      default:
        return cmp(fullName(a), fullName(b)) || cmp(a.email || "", b.email || "");
    }
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <BackButton fallback="/admin" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">
          Usuarios
          <span className="ml-2 rounded-full bg-gray-100 px-3 py-1 align-middle text-sm font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
            {users.length}
          </span>
        </h1>
        <button type="button" className="btn btn-primary" onClick={saveAll} disabled={busy === "all"}>
          <i className="ri-save-3-line" /> {busy === "all" ? "Guardando…" : "Guardar todo"}
        </button>
      </div>
      <p className="mt-2 mb-4 text-gray-600 dark:text-gray-400">
        Despliega la lista para editar los datos de un usuario, cambiar su rol, activar sus avisos o
        restablecer su contraseña.
      </p>

      <div className="card mb-4 p-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="col-span-2 lg:col-span-1">
            <label className="label" htmlFor="user-search">Buscar</label>
            <input
              id="user-search"
              className="input"
              placeholder="Nombre, correo o ciudad…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="user-role">Rol</label>
            <select id="user-role" className="input" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="all">Todos</option>
              {ROLES.map((r) => (
                <option key={r.value} value={String(r.value)}>{r.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="user-city">Ciudad</label>
            <select id="user-city" className="input" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
              <option value="all">Todas</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="col-span-2 lg:col-span-1">
            <label className="label" htmlFor="user-sort">Ordenar por</label>
            <select id="user-sort" className="input" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="name-asc">Nombre (A-Z)</option>
              <option value="name-desc">Nombre (Z-A)</option>
              <option value="email-asc">Correo (A-Z)</option>
              <option value="email-desc">Correo (Z-A)</option>
              <option value="city-asc">Ciudad (A-Z)</option>
              <option value="city-desc">Ciudad (Z-A)</option>
              <option value="role-desc">Rol (mayor a menor)</option>
              <option value="role-asc">Rol (menor a mayor)</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {filtered.length === users.length
              ? `${users.length} ${users.length === 1 ? "usuario" : "usuarios"}`
              : `${filtered.length} de ${users.length} usuarios`}
          </p>
          <button
            type="button"
            className="btn btn-outline"
            aria-expanded={listOpen}
            aria-controls="users-list"
            onClick={() => setListOpen((v) => !v)}
          >
            <i className={listOpen ? "ri-arrow-up-s-line" : "ri-arrow-down-s-line"} />
            {listOpen ? "Ocultar lista" : "Mostrar lista"}
          </button>
        </div>
      </div>

      {msg && <p className="mb-3 rounded bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{msg}</p>}
      {error && <p className="mb-3 rounded bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p>}

      <div id="users-list" className={listOpen ? "space-y-3" : "hidden"}>
        {sorted.map((u) => {
          const d = drafts[u.id] || { name: u.name, surname: u.surname, city: u.city, role: u.role };
          const isOwner = Number(u.role) === 2;
          const expanded = openId === u.id;
          const name = [u.name, u.surname].filter(Boolean).join(" ").trim();
          const primary = name || u.email || "—";
          const secondary = name ? (u.email || cityOf(u)) : cityOf(u);
          return (
            <div key={u.id} className="card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenId(expanded ? null : u.id)}
                aria-expanded={expanded}
                className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/60"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <i className={`${expanded ? "ri-arrow-down-s-line" : "ri-arrow-right-s-line"} shrink-0 text-gray-400`} />
                  <i className="ri-user-3-line shrink-0 text-gray-400" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-gray-800 dark:text-gray-100">{primary}</span>
                    {secondary && (
                      <span className="block truncate text-xs text-gray-400">{secondary}</span>
                    )}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                    isOwner
                      ? "bg-primary/10 text-primary"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                  }`}
                >
                  {roleLabel(u.role)}
                </span>
              </button>
              {expanded && (
                <div className="border-t border-gray-100 p-4 dark:border-gray-800">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="label">Nombre</label>
                      <input className="input" value={d.name} onChange={(e) => set(u.id, { name: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Apellidos</label>
                      <input className="input" value={d.surname} onChange={(e) => set(u.id, { surname: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Ciudad</label>
                      <input className="input" value={d.city} onChange={(e) => set(u.id, { city: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Rol</label>
                      {isOwner ? (
                        <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Propietario</span>
                      ) : (
                        <select className="input" value={d.role} onChange={(e) => set(u.id, { role: Number(e.target.value) })}>
                          {ROLES.filter((r) => r.value !== 2).map((r) => (
                            <option key={r.value} value={r.value}>{r.label}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" className="btn btn-outline" onClick={() => saveOne(u)} disabled={busy === u.id}>
                      <i className="ri-save-line" /> Guardar
                    </button>
                    <button type="button" className="btn btn-outline" onClick={() => reset(u)}>
                      <i className="ri-lock-password-line" /> Reset contraseña
                    </button>
                    <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                      <input type="checkbox" checked={u.notifications !== false} onChange={(e) => toggleNotif(u, e.target.checked)} />
                      Avisos {u.notifications !== false ? "activados" : "desactivados"}
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && <p className="text-gray-400">No hay usuarios que coincidan.</p>}
      </div>
    </div>
  );
}
