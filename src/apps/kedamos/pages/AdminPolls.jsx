import { useEffect, useState } from "react";
import { addPoll, deletePoll, getPollVotes, getPolls } from "@/lib/siteApi";
import { useAuth } from "@/lib/authContext";
import useFlash from "@/lib/useFlash";
import Flash from "@/components/admin/Flash";
import BackButton from "@/components/layout/BackButton";

// Gestión de encuestas (crear/borrar) desde el Panel de control.
export default function AdminPolls() {
  const { user } = useAuth();
  const [polls, setPolls] = useState([]);
  const [votes, setVotes] = useState({});
  const [form, setForm] = useState({ question: "", options: "", ends_at: "" });
  const [loading, setLoading] = useState(true);
  const { msg, error, setError, ok } = useFlash();

  const load = async () => {
    setLoading(true);
    try {
      const list = await getPolls({ includeInactive: true });
      setPolls(list);
      const entries = await Promise.all(list.map(async (p) => [p.id, await getPollVotes(p.id)]));
      setVotes(Object.fromEntries(entries));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const create = async (e) => {
    e.preventDefault();
    const options = form.options.split("\n").map((s) => s.trim()).filter(Boolean);
    if (!form.question.trim() || options.length < 2) {
      return setError("Escribe una pregunta y al menos 2 opciones (una por línea).");
    }
    try {
      await addPoll({ question: form.question.trim(), options, created_by: user.id, ends_at: form.ends_at || null });
      setForm({ question: "", options: "", ends_at: "" });
      ok("Encuesta creada.", 3000);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("¿Eliminar esta encuesta?")) return;
    try {
      await deletePoll(id);
      ok("Encuesta eliminada.", 3000);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Gestión de encuestas</h1>
      <p className="mb-4 text-gray-600 dark:text-gray-400">
        Crea encuestas para la web y consulta los votos. Los usuarios votan desde la portada (botón «Ver encuestas»).
      </p>
      <Flash msg={msg} error={error} />

      <form onSubmit={create} className="card mb-6 space-y-3 p-6">
        <h2 className="text-lg">Nueva encuesta</h2>
        <input
          className="input"
          placeholder="Pregunta (p. ej. ¿Qué actividad prefieres para las fiestas?)"
          value={form.question}
          onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))}
        />
        <textarea
          className="input"
          rows={4}
          placeholder={"Una opción por línea:\nConcurso de tortillas\nRuta de senderismo\nVerbena"}
          value={form.options}
          onChange={(e) => setForm((f) => ({ ...f, options: e.target.value }))}
        />
        <div>
          <label className="label" htmlFor="ends_at">Fecha de fin (opcional)</label>
          <input id="ends_at" type="date" className="input" value={form.ends_at} onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))} />
          <p className="mt-1 text-xs text-gray-400">Pasada esa fecha se cierra la votación y se muestran los resultados.</p>
        </div>
        <button className="btn btn-primary">Crear encuesta</button>
      </form>

      {loading ? (
        <p className="text-gray-400">Cargando…</p>
      ) : polls.length === 0 ? (
        <p className="text-gray-400">Todavía no hay encuestas.</p>
      ) : (
        <div className="space-y-3">
          {polls.map((p) => {
            const vs = votes[p.id] || [];
            const counts = {};
            for (const v of vs) counts[v.option_index] = (counts[v.option_index] || 0) + 1;
            return (
              <div key={p.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 dark:text-gray-100">{p.question}</p>
                    <p className="text-xs text-gray-400">
                      {p.active ? "Activa" : "Inactiva"}
                      {p.ends_at ? ` · fin ${p.ends_at}` : ""} · {vs.length} votos
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-compact"
                    title="Borrar encuesta"
                    aria-label="Borrar encuesta"
                    onClick={() => remove(p.id)}
                  >
                    <i className="ri-delete-bin-line" aria-hidden="true" />
                    <span className="hidden md:inline">Borrar</span>
                  </button>
                </div>
                <ul className="mt-2 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                  {(p.options || []).map((o, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span className="truncate">{o}</span>
                      <span className="text-gray-400">{counts[i] || 0}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
