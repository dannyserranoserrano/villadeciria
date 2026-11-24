import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import BackButton from "@/components/layout/BackButton";
import indice from "@/data/indiceOnomastico.json";

export default function IndiceOnomastico() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [open, setOpen] = useState(null);

  const categories = ["Personas", "Lugares", "Instituciones", "Cargos"];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return indice.filter((e) => {
      if (cat !== "all" && e.category !== cat) return false;
      if (!q) return true;
      const hay = `${e.name} ${e.variantes} ${e.documentos} ${e.notas} ${e.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, cat]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <BackButton fallback="/historia" />
      <h1 className="font-pacifico text-4xl mb-2">Índice onomástico y toponímico de Ciria</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-6">
        101 entradas (personas, lugares, instituciones y cargos) extraídas de los manuscritos y
        documentos de la Biblioteca histórica de Ciria.
      </p>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => setCat("all")}
          className={`btn btn-sm ${cat === "all" ? "btn-primary" : "btn-outline"}`}
        >
          Todos ({indice.length})
        </button>
        {categories.map((c) => {
          const n = indice.filter((e) => e.category === c).length;
          return (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`btn btn-sm ${cat === c ? "btn-primary" : "btn-outline"}`}
            >
              {c} ({n})
            </button>
          );
        })}
      </div>

      <input
        type="search"
        placeholder="Buscar por nombre, lugar, variante o documento…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="input w-full md:w-1/2 mb-4"
      />

      <p className="mb-4 text-sm text-gray-500">{filtered.length} entrada(s).</p>

      <div className="space-y-2">
        {filtered.map((e, i) => {
          const isOpen = open === i;
          return (
            <div key={i} className="card p-3">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="font-semibold">{e.name}</span>
                <span className="text-xs text-gray-500">{e.category}</span>
              </button>
              {isOpen && (
                <div className="mt-2 space-y-1 text-sm">
                  {e.variantes && (
                    <p><span className="font-medium">Variantes:</span> {e.variantes}</p>
                  )}
                  {e.documentos && (
                    <p><span className="font-medium">Documentos:</span> {e.documentos}</p>
                  )}
                  {e.notas && (
                    <p><span className="font-medium">Notas:</span> {e.notas}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && <p className="text-gray-500">Sin resultados.</p>}
      </div>

      <div className="mt-6">
        <Link to="/historia" className="text-primary hover:underline">← Volver a Archivos históricos</Link>
      </div>
    </div>
  );
}