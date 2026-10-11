import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/authContext";
import { useAuthGate } from "@/lib/useAuthGate";
import { addNeighbor, deleteNeighbor, getNeighbors } from "@/lib/siteApi";

const EMPTY = { name: "", city: "", country: "", message: "", lat: "", lng: "" };

export default function Vecinos() {
  const { user, isAdmin } = useAuth();
  const gate = useAuthGate();
  const [list, setList] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () =>
    getNeighbors()
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const grouped = useMemo(() => {
    const map = {};
    for (const n of list) (map[n.country] ||= []).push(n);
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
  }, [list]);

  const submit = (e) => {
    e.preventDefault();
    gate(async () => {
      if (!form.name.trim() || !form.country.trim()) {
        setError("El nombre y el país son obligatorios.");
        return;
      }
      try {
        await addNeighbor({
          user_id: user.id,
          name: form.name.trim(),
          city: form.city.trim() || null,
          country: form.country.trim(),
          message: form.message.trim() || null,
          lat: form.lat ? Number(form.lat) : null,
          lng: form.lng ? Number(form.lng) : null,
        });
        setForm(EMPTY);
        setError("");
        await load();
      } catch (err) {
        setError(err.message);
      }
    });
  };

  const remove = async (id) => {
    if (!confirm("¿Quitar este vecino de la lista?")) return;
    try {
      await deleteNeighbor(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <h1 className="font-pacifico text-4xl">Vecinos por el mundo</h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Cirianos y amigos repartidos por el mundo. Añade tu rincón (requiere iniciar sesión).
      </p>

      <form onSubmit={submit} className="card mt-6 grid gap-3 p-6 sm:grid-cols-2">
        <input className="input" placeholder="Nombre" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        <input className="input" placeholder="País" value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} />
        <input className="input" placeholder="Ciudad (opcional)" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
        <input className="input" placeholder="Mensaje (opcional)" value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} />
        <input className="input" placeholder="Latitud (opcional)" value={form.lat} onChange={(e) => setForm((f) => ({ ...f, lat: e.target.value }))} />
        <input className="input" placeholder="Longitud (opcional)" value={form.lng} onChange={(e) => setForm((f) => ({ ...f, lng: e.target.value }))} />
        <div className="sm:col-span-2">
          <button className="btn btn-primary">Añadirme</button>
        </div>
      </form>

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      {loading && <p className="mt-6 text-sm text-gray-400">Cargando…</p>}
      {!loading && list.length === 0 && <p className="mt-6 text-sm text-gray-400">Todavía no hay nadie en la lista. ¡Sé el primero!</p>}

      <div className="mt-6 space-y-6 md:space-y-8">
        {grouped.map(([country, people]) => (
          <div key={country}>
            <h2 className="flex items-center gap-2 text-xl">
              <i className="ri-earth-line text-primary" /> {country}
              <span className="text-sm font-normal text-gray-400">({people.length})</span>
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {people.map((n) => (
                <div key={n.id} className="card p-4">
                  <div className="flex items-start justify-between">
                    <p className="font-semibold">
                      {n.name}
                      {n.city ? <span className="font-normal text-gray-500 dark:text-gray-400"> · {n.city}</span> : null}
                    </p>
                    {(isAdmin || n.user_id === user?.id) && (
                      <button className="text-gray-400 hover:text-red-500" onClick={() => remove(n.id)} title="Quitar">
                        <i className="ri-close-line" />
                      </button>
                    )}
                  </div>
                  {n.message && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{n.message}</p>}
                  {n.lat != null && n.lng != null && (
                    <a
                      className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                      href={`https://www.google.com/maps?q=${n.lat},${n.lng}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <i className="ri-map-pin-line" /> Ver en el mapa
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
