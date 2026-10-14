import { useEffect, useState } from "react";
import { getAutomations, updateAutomation } from "@/lib/media";

const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export default function AdminAutomatizaciones() {
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState({}); // { [key]: { enabled, hour, day } }
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = () =>
    getAutomations()
      .then((a) => {
        setRows(a);
        setDraft(Object.fromEntries(a.map((x) => [x.key, { enabled: x.enabled, hour: x.hour, day: x.day }])));
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const set = (key, patch) => setDraft((d) => ({ ...d, [key]: { ...d[key], ...patch } }));

  const save = async (key) => {
    setMsg("");
    setError("");
    setBusy(key);
    try {
      const d = draft[key];
      await updateAutomation({
        key,
        enabled: d.enabled,
        hour: d.hour === "" || d.hour === null ? null : Number(d.hour),
        day: d.day === "" || d.day === null ? null : Number(d.day),
      });
      setMsg("Guardado.");
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-3xl">Automatizaciones</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Todo lo que se envía o publica solo. Actívalo o desactívalo y ajusta el horario.
      </p>
      {msg && <p className="mb-3 text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
      {error && <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="space-y-3">
        {rows.map((r) => {
          const d = draft[r.key] || { enabled: r.enabled, hour: r.hour, day: r.day };
          const hasHour = r.key === "daily_weather" || r.key === "auto_publish" || r.key === "social_report" || r.key === "lottery_digest";
          const hasDay = r.key === "social_report";
          return (
            <div key={r.key} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 dark:text-gray-100">{r.label}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{r.description}</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={d.enabled} onChange={(e) => set(r.key, { enabled: e.target.checked })} />
                  <span className="text-sm text-gray-600 dark:text-gray-300">{d.enabled ? "Activa" : "Inactiva"}</span>
                </label>
              </div>

              <div className="mt-3 flex flex-wrap items-end gap-3">
                {hasHour && (
                  <div>
                    <label className="label" htmlFor={`h-${r.key}`}>Hora</label>
                    <input
                      id={`h-${r.key}`}
                      type="number"
                      min="0"
                      max="23"
                      className="input w-24"
                      value={d.hour ?? ""}
                      onChange={(e) => set(r.key, { hour: e.target.value })}
                    />
                  </div>
                )}
                {hasDay && (
                  <div>
                    <label className="label" htmlFor={`d-${r.key}`}>Día</label>
                    <select id={`d-${r.key}`} className="input" value={d.day ?? ""} onChange={(e) => set(r.key, { day: e.target.value })}>
                      {DAYS.map((dd, i) => (
                        <option key={i} value={i}>{dd}</option>
                      ))}
                    </select>
                  </div>
                )}
                <button type="button" className="btn btn-primary" onClick={() => save(r.key)} disabled={busy === r.key}>
                  {busy === r.key ? "Guardando…" : "Guardar"}
                </button>
              </div>
            </div>
          );
        })}
        {rows.length === 0 && !error && <p className="text-gray-400">Cargando…</p>}
      </div>
    </div>
  );
}
