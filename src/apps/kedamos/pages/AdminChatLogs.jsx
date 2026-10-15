import { useEffect, useMemo, useState } from "react";
import { getChatLogs } from "@/lib/siteApi";
import BackButton from "@/components/layout/BackButton";

const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

export default function AdminChatLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getChatLogs()
      .then(setLogs)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const top = useMemo(() => {
    const map = new Map();
    for (const l of logs) {
      const key = norm(l.question);
      const cur = map.get(key) || { question: l.question, count: 0 };
      cur.count++;
      map.set(key, cur);
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 25);
  }, [logs]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Preguntas del asistente</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Qué le pide la gente al asistente de la web. Útil para mejorar el contenido.
      </p>

      {error && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p>}

      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{logs.length}</div>
          <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Preguntas registradas</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{top.length}</div>
          <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Distintas (top)</div>
        </div>
      </div>

      {loading && <p className="mt-6 text-sm text-gray-400">Cargando…</p>}

      <h2 className="mt-8 text-xl">Más repetidas</h2>
      <div className="card mt-3 divide-y divide-gray-100 dark:divide-gray-700">
        {top.map((t) => (
          <div key={norm(t.question)} className="flex items-center justify-between gap-3 p-3">
            <span className="text-sm text-gray-700 dark:text-gray-200">{t.question}</span>
            <span className="flex-shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{t.count}</span>
          </div>
        ))}
        {!loading && top.length === 0 && <p className="p-4 text-sm text-gray-400">Todavía no hay preguntas registradas.</p>}
      </div>

      <h2 className="mt-8 text-xl">Últimas preguntas</h2>
      <div className="card mt-3 divide-y divide-gray-100 dark:divide-gray-700">
        {logs.slice(0, 50).map((l) => (
          <div key={l.id} className="flex items-center justify-between gap-3 p-3">
            <span className="text-sm text-gray-700 dark:text-gray-200">{l.question}</span>
            <span className="flex-shrink-0 text-xs text-gray-400">
              {new Date(l.created_at).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        ))}
        {!loading && logs.length === 0 && <p className="p-4 text-sm text-gray-400">Todavía no hay preguntas registradas.</p>}
      </div>
    </div>
  );
}
