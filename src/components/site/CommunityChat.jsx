import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/authContext";
import {
  deleteMessage,
  getMessages,
  listProfileNames,
  sendMessage,
  subscribeMessages,
  unsubscribe,
  updateMessage,
} from "@/lib/siteApi";

const fmtTime = (iso) =>
  new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

// Líneas "encriptadas" para quien no ha iniciado sesión.
const ENCRYPTED = ["▓▓▓▓▓ ▓▓▓ ▓▓▓▓▓▓", "▓▓ ▓▓▓▓▓▓▓ ▓▓▓▓ ▓▓", "▓▓▓▓ ▓▓▓▓ ▓▓▓ ▓▓▓▓▓▓▓", "▓▓▓ ▓▓▓▓▓▓ ▓▓ ▓▓▓"];

/**
 * Chat de la comunidad. Si no hay sesión muestra los mensajes "encriptados" y
 * un aviso de que hay que entrar. Se usa en la portada y en /chat.
 */
export default function CommunityChat({ heightClass = "h-[60vh]" }) {
  const { user, isAdmin } = useAuth();
  const [messages, setMessages] = useState([]);
  const [names, setNames] = useState({});
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const listRef = useRef(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let channel;
    (async () => {
      try {
        const [msgs, profs] = await Promise.all([getMessages(), listProfileNames()]);
        setNames(Object.fromEntries(profs.map((p) => [p.id, `${p.name || "Vecino"}${p.surname ? " " + p.surname : ""}`])));
        setMessages(msgs);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
      channel = subscribeMessages({
        onInsert: (payload) => setMessages((m) => (m.some((x) => x.id === payload.new.id) ? m : [...m, payload.new])),
        onDelete: (payload) => setMessages((m) => m.filter((x) => x.id !== payload.old.id)),
        onUpdate: (payload) => setMessages((m) => m.map((x) => (x.id === payload.new.id ? { ...x, ...payload.new } : x))),
      });
    })();
    return () => unsubscribe(channel);
  }, [user]);

  useEffect(() => {
    // Baja dentro del propio contenedor del chat (no arrastra la página).
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = async (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    setText("");
    try {
      await sendMessage(user.id, content);
    } catch (err) {
      setError(err.message);
      setText(content);
    }
  };

  const remove = async (id) => {
    if (!confirm("¿Borrar este mensaje?")) return;
    try {
      await deleteMessage(id);
      setMessages((m) => m.filter((x) => x.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const saveEdit = async () => {
    if (!editing) return;
    const content = editing.text.trim();
    if (!content) return;
    try {
      await updateMessage(editing.id, content);
      setMessages((m) => m.map((x) => (x.id === editing.id ? { ...x, content, edited_at: new Date().toISOString() } : x)));
      setEditing(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const nameOf = (id) => (id ? names[id] || "Vecino" : "Usuario eliminado");

  if (!user) {
    return (
      <div className={`card flex ${heightClass} flex-col overflow-hidden p-0`}>
        <div className="flex-1 space-y-3 overflow-hidden p-4">
          {ENCRYPTED.map((t, i) => (
            <div key={i} className={`flex ${i % 2 ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[80%] select-none rounded-2xl bg-gray-200 px-4 py-2.5 font-mono text-sm text-gray-400 blur-[2px] dark:bg-gray-700 dark:text-gray-500">
                {t}
              </div>
            </div>
          ))}
          <div className="rounded-2xl bg-primary/10 p-4 text-center text-sm text-gray-700 dark:text-gray-200">
            <i className="ri-lock-line" /> <b>No estás logueado.</b>
            <Link to="/login" className="ml-1 font-medium text-primary hover:underline">Entra para ver y escribir</Link>.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`card flex ${heightClass} flex-col overflow-hidden p-0`}>
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {loading && <p className="text-center text-sm text-gray-400">Cargando mensajes…</p>}
        {!loading && messages.length === 0 && (
          <p className="text-center text-sm text-gray-400">Aún no hay mensajes. ¡Sé el primero!</p>
        )}
        {messages.map((m) => {
          const mine = user && m.user_id === user.id;
          const isEditing = editing?.id === m.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`group rounded-2xl px-4 py-2 ${isEditing ? "w-full max-w-[85%]" : "max-w-[80%]"} ${mine ? "bg-primary text-white" : "bg-gray-100 dark:bg-gray-700"}`}>
                {!mine && <p className="text-xs font-semibold text-primary">{nameOf(m.user_id)}</p>}
                {isEditing ? (
                  <div className="w-full space-y-2">
                    <textarea
                      className="input text-sm text-gray-900"
                      rows={2}
                      value={editing.text}
                      onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                      autoFocus
                    />
                    <div className="flex flex-wrap gap-2">
                      <button className="btn btn-success text-xs" disabled={!editing.text.trim()} onClick={saveEdit}>
                        Guardar
                      </button>
                      <button className="btn btn-outline text-xs" onClick={() => setEditing(null)}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap break-words text-sm">{m.content}</p>
                )}
                <div className={`mt-1 flex items-center gap-2 text-[10px] ${mine ? "text-white/70" : "text-gray-400"}`}>
                  <span>{fmtTime(m.created_at)}</span>
                  {m.edited_at && <span>· editado</span>}
                  {mine && !isEditing && (
                    <button
                      className="transition opacity-0 group-hover:opacity-100"
                      onClick={() => setEditing({ id: m.id, text: m.content })}
                      title="Editar mi mensaje"
                    >
                      <i className="ri-pencil-line" />
                    </button>
                  )}
                  {(mine || isAdmin) && !isEditing && (
                    <button
                      className={`transition ${isAdmin ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
                      onClick={() => remove(m.id)}
                      title={mine ? "Borrar mi mensaje" : "Borrar mensaje (moderación)"}
                    >
                      <i className="ri-delete-bin-line" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {error && <p className="px-4 text-sm text-red-500">{error}</p>}

      <form onSubmit={send} className="flex gap-2 border-t border-gray-200 p-3 dark:border-gray-700">
        <input
          className="input flex-1"
          value={text}
          maxLength={1000}
          placeholder="Escribe un mensaje…"
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn btn-primary" disabled={!text.trim()}>Enviar</button>
      </form>
    </div>
  );
}
