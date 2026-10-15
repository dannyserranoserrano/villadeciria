import { useEffect, useState } from "react";
import { useAuth } from "@/lib/authContext";
import { useAuthGate } from "@/lib/useAuthGate";
import { addPoll, deletePoll, getPollVotes, getPolls, votePoll } from "@/lib/siteApi";
import PollCarousel from "@/apps/web/components/PollCarousel";
import BackButton from "@/components/layout/BackButton";

export default function Encuestas() {
  const { user, isAdmin } = useAuth();
  const gate = useAuthGate();
  const [polls, setPolls] = useState([]);
  const [votes, setVotes] = useState({});
  const [form, setForm] = useState({ question: "", options: "", ends_at: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const list = await getPolls({ includeInactive: isAdmin });
      setPolls(list);
      const entries = await Promise.all(list.map(async (p) => [p.id, await getPollVotes(p.id)]));
      setVotes(Object.fromEntries(entries));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const vote = (pollId, idx) =>
    gate(async () => {
      try {
        await votePoll(pollId, user.id, idx);
        await load();
      } catch (err) {
        setError(err.message);
      }
    });

  const create = async (e) => {
    e.preventDefault();
    const options = form.options.split("\n").map((s) => s.trim()).filter(Boolean);
    if (!form.question.trim() || options.length < 2) {
      setError("Escribe una pregunta y al menos 2 opciones (una por línea).");
      return;
    }
    try {
      await addPoll({ question: form.question.trim(), options, created_by: user.id, ends_at: form.ends_at || null });
      setForm({ question: "", options: "", ends_at: "" });
      setError("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    if (!confirm("¿Eliminar esta encuesta?")) return;
    try {
      await deletePoll(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      <BackButton />
      <h1 className="font-pacifico text-4xl">Encuestas</h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Opina sobre las cosas del pueblo. Votar requiere iniciar sesión.</p>

      {isAdmin && (
        <form onSubmit={create} className="card mt-6 space-y-3 p-6">
          <h2 className="text-lg">Nueva encuesta (admin)</h2>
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
      )}

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      <div className="mt-6">
        {loading && <p className="text-sm text-gray-400">Cargando…</p>}
        {!loading && polls.length === 0 && <p className="text-sm text-gray-400">Todavía no hay encuestas.</p>}
        {!loading && polls.length > 0 && (
          <PollCarousel
            polls={polls}
            votes={votes}
            userId={user?.id}
            onVote={(pollId, i) => vote(pollId, i)}
            onDelete={isAdmin ? remove : null}
          />
        )}
      </div>
    </div>
  );
}
