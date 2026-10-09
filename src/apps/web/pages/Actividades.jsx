import { useEffect, useMemo, useState } from "react";
import { getActivities, getFestivities } from "@/lib/siteApi";
import Modal from "@/components/site/Modal";

const FILTERS = ["todas", "senderismo", "gastronomia", "cultura", "festividades"];

export default function Actividades() {
  const [activities, setActivities] = useState([]);
  const [festivities, setFestivities] = useState([]);
  const [filter, setFilter] = useState("todas");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    getActivities().then(setActivities).catch(() => {});
    getFestivities().then(setFestivities).catch(() => {});
  }, []);

  const items = useMemo(() => {
    const all = [
      ...activities.map((a) => ({ ...a, kind: "actividad" })),
      ...festivities.map((f) => ({ ...f, kind: "festividad" })),
    ];
    return filter === "todas" ? all : all.filter((x) => x.type === filter);
  }, [activities, festivities, filter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl">Actividades</h1>
      <p className="mt-2 text-gray-600">Rutas, planes y festividades del municipio.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-sm capitalize transition-colors ${
              filter === f ? "bg-primary text-white" : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <button key={`${it.kind}-${it.id}`} className="group card overflow-hidden text-left" onClick={() => setSelected(it)}>
            {it.image && (
              <div className="h-44 overflow-hidden">
                <img src={it.image} alt={it.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
            )}
            <div className="p-5">
              <span className="inline-block rounded bg-primary/10 px-2 py-0.5 text-xs font-medium capitalize text-primary">{it.type}</span>
              <h3 className="mt-2 text-lg">{it.name}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-gray-500">{it.description}</p>
            </div>
          </button>
        ))}
      </div>

      <Modal open={!!selected} title={selected?.name} image={selected?.image} onClose={() => setSelected(null)}>
        <p className="whitespace-pre-line">{selected?.description}</p>
        {selected?.kind === "actividad" && (
          <p className="text-sm text-gray-500">
            <strong>Dificultad:</strong> {selected.difficulty} · <strong>Temporada:</strong> {selected.season}
          </p>
        )}
        {selected?.kind === "festividad" && (
          <p className="text-sm text-gray-500">
            <strong>Lugar:</strong> {selected.place} · <strong>Fecha:</strong> {selected.date}
          </p>
        )}
      </Modal>
    </div>
  );
}
