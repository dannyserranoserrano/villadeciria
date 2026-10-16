import { useEffect, useMemo, useState } from "react";
import { deleteMessage, getMessages, listProfileNames } from "@/lib/siteApi";
import useFlash from "@/lib/useFlash";
import Flash from "@/components/admin/Flash";
import BackButton from "@/components/layout/BackButton";

// Moderación del chat de la comunidad: revisar y borrar mensajes.
export default function AdminChatModeration() {
  const [messages, setMessages] = useState([]);
  const [names, setNames] = useState({});
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const { msg, error, setError, ok } = useFlash();

  const load = async () => {
    setLoading(true);
    try {
      const [msgs, profs] = await Promise.all([getMessages(300), listProfileNames()]);
      setNames(
        Object.fromEntries(profs.map((p) => [p.id, `${p.name || "Vecino"}${p.surname ? " " + p.surname : ""}`])),
      );
      setMessages([...msgs].reverse()); // más recientes primero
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

  const nameOf = (id) => (id ? names[id] || "Vecino" : "Usuario eliminado");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return messages;
    return messages.filter((m) => (m.content || "").toLowerCase().includes(query));
  }, [messages, q]);

  const remove = async (m) => {
    if (!window.confirm("¿Borrar este mensaje?")) return;
    try {
      await deleteMessage(m.id);
      setMessages((list) => list.filter((x) => x.id !== m.id));
      ok("Mensaje borrado.", 3000);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Mensajes del chat</h1>
      <p className="mb-4 text-gray-600 dark:text-gray-400">
        Revisa y borra mensajes del chat de la comunidad (irrespetuosos, spam, etc.).
      </p>
      <Flash msg={msg} error={error} />

      <div className="relative mb-3">
        <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9"
          placeholder="Buscar en los mensajes…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <button type="button" className="btn btn-outline mb-4" onClick={load}>
        <i className="ri-refresh-line" /> Actualizar
      </button>

      {loading ? (
        <p className="text-gray-400">Cargando…</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-400">No hay mensajes.</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((m) => (
            <div key={m.id} className="card flex items-start justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-primary">{nameOf(m.user_id)}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-200">{m.content}</p>
                <p className="mt-1 text-[11px] text-gray-400">
                  {new Date(m.created_at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}
                </p>
              </div>
              <button type="button" className="btn btn-danger shrink-0" onClick={() => remove(m)} title="Borrar mensaje">
                <i className="ri-delete-bin-line" /> Borrar
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
