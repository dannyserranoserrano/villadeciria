import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/authContext";
import { useAuthGate } from "@/lib/useAuthGate";
import { addNeighbor, deleteNeighbor, getNeighbors } from "@/lib/siteApi";

const EMPTY = { name: "", city: "", country: "", message: "" };

// Banderas para los países más habituales (por nombre en español/inglés).
const FLAGS = {
  "españa": "🇪🇸", espana: "🇪🇸", spain: "🇪🇸",
  francia: "🇫🇷", france: "🇫🇷",
  alemania: "🇩🇪", germany: "🇩🇪",
  italia: "🇮🇹", italy: "🇮🇹",
  "reino unido": "🇬🇧", inglaterra: "🇬🇧", "united kingdom": "🇬🇧",
  portugal: "🇵🇹",
  "estados unidos": "🇺🇸", eeuu: "🇺🇸", "usa": "🇺🇸",
  méxico: "🇲🇽", mexico: "🇲🇽",
  argentina: "🇦🇷", colombia: "🇨🇴", chile: "🇨🇱", perú: "🇵🇪", peru: "🇵🇪",
  brasil: "🇧🇷", brazil: "🇧🇷", uruguay: "🇺🇾",
  suiza: "🇨🇭", "países bajos": "🇳🇱", "paises bajos": "🇳🇱", holanda: "🇳🇱",
  bélgica: "🇧🇪", belgica: "🇧🇪", irlanda: "🇮🇪", austria: "🇦🇹",
  suecia: "🇸🇪", noruega: "🇳🇴", dinamarca: "🇩🇰", "república checa": "🇨🇿",
  australia: "🇦🇺", canadá: "🇨🇦", canada: "🇨🇦", japón: "🇯🇵", japon: "🇯🇵",
};

const flagOf = (country) => FLAGS[(country || "").trim().toLowerCase()] || "🌍";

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
    if (!confirm("¿Quitar este mensaje del muro?")) return;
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
        El muro de los cirianos y amigos repartidos por el mundo. Deja tu rincón y un saludo (requiere iniciar sesión).
      </p>

      {!loading && list.length > 0 && (
        <p className="mt-4 flex flex-wrap gap-4 text-sm font-medium text-primary">
          <span><i className="ri-group-line" /> {list.length} vecino{list.length !== 1 ? "s" : ""}</span>
          <span><i className="ri-earth-line" /> {grouped.length} país{grouped.length !== 1 ? "es" : ""}</span>
        </p>
      )}

      <form onSubmit={submit} className="card mt-6 grid gap-3 p-6 sm:grid-cols-2">
        <input className="input" placeholder="Nombre" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        <input className="input" placeholder="País" value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} />
        <input className="input" placeholder="Ciudad (opcional)" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
        <input className="input" placeholder="Tu mensaje o saludo (opcional)" value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} />
        <div className="sm:col-span-2">
          <button className="btn btn-primary"><i className="ri-pushpin-2-line" /> Clavar en el muro</button>
        </div>
      </form>

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      {loading && <p className="mt-6 text-sm text-gray-400">Cargando…</p>}
      {!loading && list.length === 0 && (
        <p className="mt-6 text-sm text-gray-400">El muro está vacío. ¡Sé el primero en clavar tu mensaje!</p>
      )}

      <div className="mt-6 space-y-6 md:space-y-8">
        {grouped.map(([country, people]) => (
          <div key={country}>
            <h2 className="flex items-center gap-2 text-xl">
              <span aria-hidden>{flagOf(country)}</span> {country}
              <span className="text-sm font-normal text-gray-400">({people.length})</span>
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {people.map((n) => (
                <div key={n.id} className="card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">
                      <i className="ri-map-pin-2-line mr-1 text-primary" />
                      {n.name}
                      {n.city ? <span className="font-normal text-gray-500 dark:text-gray-400"> · {n.city}</span> : null}
                    </p>
                    {(isAdmin || n.user_id === user?.id) && (
                      <button className="text-gray-400 hover:text-red-500" onClick={() => remove(n.id)} title="Quitar del muro">
                        <i className="ri-close-line" />
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-sm italic text-gray-600 dark:text-gray-300">
                    <i className="ri-double-quotes-l text-primary/60" /> {n.message || "Un saludo desde aquí."}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
