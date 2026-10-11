import { useMemo, useState } from "react";
import Modal from "@/components/site/Modal";
import { categoryOf, FILTER_LABELS } from "../config";
import { useAuthGate } from "@/lib/useAuthGate";

export default function ActividadesGrid({ activities, festivities }) {
  const [filter, setFilter] = useState(null);
  const [selected, setSelected] = useState(null);
  const gate = useAuthGate();

  const all = useMemo(
    () => [
      ...(activities || []).map((a) => ({ ...a, season: a.season || "Todo el año", kind: "actividad" })),
      ...(festivities || []).map((f) => ({ ...f, season: f.date || "fechas variables", kind: "festividad" })),
    ],
    [activities, festivities],
  );

  const categories = useMemo(() => ["all", ...new Set(all.map((a) => a.type).filter(Boolean))], [all]);
  const items = filter === null ? [] : filter === "all" ? all : all.filter((a) => a.type === filter);

  return (
    <section id="actividades" className="py-12 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-pacifico mb-8 text-center text-4xl">Actividades y Eventos</h2>
        <p className="mx-auto mb-8 md:mb-16 max-w-3xl text-center text-gray-700 dark:text-gray-300">
          Descubre todas las experiencias que puedes disfrutar durante tu visita a la Villa de Ciria
        </p>

        <div className="mb-10 flex flex-wrap justify-center gap-4">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter((f) => (f === cat ? null : cat))}
              className={`whitespace-nowrap rounded-xl px-6 py-3 font-medium shadow-sm transition-colors ${
                filter === cat
                  ? "bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900"
                  : "bg-white text-gray-700 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              {FILTER_LABELS[cat] || cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>

        {filter === null ? (
          <p className="text-center text-gray-500 dark:text-gray-400">
            Elige una categoría para ver el contenido.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {items.map((item) => {
            const cat = categoryOf(item.type);
            return (
              <div key={`${item.kind}-${item.id}`} className="activity-card overflow-hidden rounded-lg bg-white shadow-md dark:bg-gray-800">
                {item.image && (
                  <div className="h-36 overflow-hidden">
                    <img src={item.image} alt={item.name} loading="lazy" className="h-full w-full object-cover object-center" />
                  </div>
                )}
                <div className="p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className={`${cat.bg} ${cat.text} rounded px-2.5 py-0.5 text-xs font-medium`}>{cat.label}</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">{item.season}</span>
                  </div>
                  <h3 className="mb-2 text-lg font-bold">{item.name}</h3>
                  <p className="line-clamp-3 mb-3 text-sm text-gray-700 dark:text-gray-300">{item.description}</p>
                  <div className="text-center">
                    <button
                      onClick={() => gate(() => setSelected(item))}
                      className="mx-auto flex items-center justify-center whitespace-nowrap text-sm font-medium text-primary hover:text-blue-700"
                    >
                      Leer más
                      <span className="ml-1 flex h-4 w-4 items-center justify-center">
                        <i className="ri-arrow-right-line" />
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </div>

      <Modal open={!!selected} title={selected?.name} image={selected?.image} onClose={() => setSelected(null)}>
        <span className={`mb-2 inline-block rounded px-2.5 py-0.5 text-xs font-medium ${categoryOf(selected?.type).bg} ${categoryOf(selected?.type).text}`}>
          {categoryOf(selected?.type).label}
        </span>
        <p className="whitespace-pre-line">{selected?.description}</p>
        {selected?.kind === "actividad" && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            <strong>Dificultad:</strong> {selected.difficulty} · <strong>Temporada:</strong> {selected.season}
          </p>
        )}
        {selected?.kind === "festividad" && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            <strong>Lugar:</strong> {selected.place} · <strong>Fecha:</strong> {selected.date}
          </p>
        )}
      </Modal>
    </section>
  );
}
