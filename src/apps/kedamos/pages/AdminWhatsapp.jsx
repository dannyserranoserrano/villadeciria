import { useEffect, useState } from "react";
import {
  getWhatsappStatus,
  getWhatsappGroups,
  getWhatsappMessages,
  setupWhatsappWebhook,
  sendWhatsappMessage,
} from "@/lib/media";

const STATUS_LABEL = {
  READY: { text: "Conectado", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  QR_REQUIRED: { text: "Esperando vinculación (QR/código)", cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  AUTHENTICATING: { text: "Autenticando…", cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  INITIALIZING: { text: "Iniciando…", cls: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
  DISCONNECTED: { text: "Desconectado", cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" },
};

export default function AdminWhatsapp() {
  const [status, setStatus] = useState(null);
  const [groups, setGroups] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadStatus = () => getWhatsappStatus().then(setStatus).catch((e) => setError(e.message));
  const loadMessages = () => getWhatsappMessages(50).then(setMessages).catch(() => {});

  useEffect(() => {
    loadStatus();
    loadMessages();
    const id = setInterval(loadMessages, 30000);
    return () => clearInterval(id);
  }, []);

  const onGroups = async () => {
    setError("");
    try {
      const g = await getWhatsappGroups();
      setGroups(Array.isArray(g) ? g : []);
    } catch (e) {
      setError(e.message);
    }
  };

  const onSetup = async () => {
    setError("");
    setMsg("");
    try {
      const r = await setupWhatsappWebhook();
      setMsg(`Webhook registrado: ${r.url}`);
    } catch (e) {
      setError(e.message);
    }
  };

  const onSend = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setBusy(true);
    try {
      await sendWhatsappMessage(text);
      setText("");
      setMsg("Mensaje enviado al grupo.");
      loadMessages();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = (v) => navigator.clipboard?.writeText(v).then(() => setMsg("Copiado al portapapeles.")).catch(() => {});
  const badge = status?.status ? STATUS_LABEL[status.status] : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-3xl">WhatsApp</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Grupo del pueblo mediante el gateway autoalojado OpenWA. Desde aquí puedes comprobar la
        conexión, enviar un mensaje y ver los últimos mensajes del grupo.
      </p>

      {/* Estado */}
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Estado de la sesión</div>
            <div className="mt-1 flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-sm font-medium ${badge?.cls || "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"}`}>
                {badge?.text || (status?.configured === false ? "Sin configurar" : "—")}
              </span>
              {status?.phone && <span className="text-sm text-gray-500 dark:text-gray-400">{status.phone}</span>}
            </div>
          </div>
          <button type="button" className="btn btn-outline" onClick={loadStatus}>
            <i className="ri-refresh-line" /> Actualizar
          </button>
        </div>
        <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">
          <b>Grupo configurado:</b>{" "}
          {status?.groupId ? (
            <span className="font-mono text-xs">{status.groupId}</span>
          ) : (
            <span className="text-amber-600 dark:text-amber-400">ninguno (añade WHATSAPP_GROUP_ID en media-service/.env)</span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline" onClick={onGroups}>
            <i className="ri-group-line" /> Ver grupos de la cuenta
          </button>
          <button type="button" className="btn btn-outline" onClick={onSetup}>
            <i className="ri-link" /> Activar recepción (webhook)
          </button>
        </div>

        {groups && (
          <div className="mt-4 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
              {groups.length} grupo(s). Copia el id del grupo del pueblo y ponlo en <code>WHATSAPP_GROUP_ID</code>.
            </p>
            <ul className="max-h-56 space-y-1 overflow-auto text-sm">
              {groups.map((g) => (
                <li key={g.id || g.name} className="flex items-center justify-between gap-2">
                  <span className="truncate">{g.name || "(sin nombre)"}</span>
                  <button type="button" className="font-mono text-xs text-primary hover:underline" onClick={() => copy(g.id)}>
                    {g.id}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Enviar */}
      <h2 className="mt-8 text-xl">Enviar un mensaje al grupo</h2>
      <form onSubmit={onSend} className="card mt-3 space-y-4 p-6">
        <textarea
          rows={4}
          className="input"
          placeholder="Escribe el mensaje…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
        />
        {msg && <p className="text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy || !status?.groupId}>
          {busy ? "Enviando…" : "Enviar al grupo"}
        </button>
      </form>

      {/* Mensajes recientes */}
      <h2 className="mt-8 text-xl">Últimos mensajes</h2>
      <div className="card mt-3 divide-y divide-gray-100 p-0 dark:divide-gray-800">
        {messages.length === 0 && (
          <p className="p-6 text-sm text-gray-500 dark:text-gray-400">
            Todavía no hay mensajes guardados. Activa la recepción (webhook) para empezar a registrarlos.
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className="flex gap-3 p-4">
            <i
              className={`ri-${m.direction === "out" ? "arrow-right-up-line text-primary" : "whatsapp-line text-emerald-600"} mt-0.5 text-lg`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                  {m.author || (m.direction === "out" ? "Yo" : "Desconocido")}
                </span>
                <span className="shrink-0 text-xs text-gray-400">
                  {new Date(m.created_at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}
                </span>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-300">
                {m.body || (m.media_type ? `[${m.media_type}]` : "(sin texto)")}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
