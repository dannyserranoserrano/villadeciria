import { useEffect, useState } from "react";
import {
  getWhatsappStatus,
  getWhatsappGroups,
  getWhatsappMessages,
  setupWhatsappWebhook,
  sendWhatsappMessage,
  composeWhatsappMessage,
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
  const [groups, setGroups] = useState([]);
  const [selectedChat, setSelectedChat] = useState("");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [points, setPoints] = useState("");
  const [composeBusy, setComposeBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadStatus = () =>
    getWhatsappStatus()
      .then((s) => {
        setStatus(s);
        if (s?.groupId) setSelectedChat((c) => c || s.groupId);
      })
      .catch((e) => setError(e.message));
  const loadMessages = () => getWhatsappMessages(50).then(setMessages).catch(() => {});
  const loadGroups = () =>
    getWhatsappGroups()
      .then((g) => setGroups(Array.isArray(g) ? g : []))
      .catch(() => {});

  useEffect(() => {
    loadStatus();
    loadGroups();
    loadMessages();
    const id = setInterval(loadMessages, 30000);
    return () => clearInterval(id);
  }, []);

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

  const onCompose = async () => {
    setError("");
    setMsg("");
    if (!points.trim()) return setError("Escribe los puntos o referencias para la IA.");
    setComposeBusy(true);
    try {
      const r = await composeWhatsappMessage(points);
      setText(r.text || "");
    } catch (e) {
      setError(e.message);
    } finally {
      setComposeBusy(false);
    }
  };

  const onSend = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setBusy(true);
    try {
      await sendWhatsappMessage(text, selectedChat || undefined);
      setText("");
      const g = groups.find((x) => x.id === selectedChat);
      setMsg(`Mensaje enviado${g ? ` a «${g.name || g.id}»` : ""}.`);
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
        conexión, enviar un mensaje a cualquier grupo y ver los últimos mensajes.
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
          <b>Grupo por defecto:</b>{" "}
          {status?.groupId ? (
            <span className="font-mono text-xs">{status.groupId}</span>
          ) : (
            <span className="text-amber-600 dark:text-amber-400">ninguno (puedes elegir abajo igualmente)</span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline" onClick={loadGroups}>
            <i className="ri-group-line" /> Ver grupos de la cuenta
          </button>
          <button type="button" className="btn btn-outline" onClick={onSetup}>
            <i className="ri-link" /> Activar recepción (webhook)
          </button>
        </div>

        {groups.length > 0 && (
          <div className="mt-4 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">{groups.length} grupo(s) disponibles.</p>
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
      <h2 className="mt-8 text-xl">Enviar un mensaje</h2>
      <form onSubmit={onSend} className="card mt-3 space-y-4 p-6">
        <div>
          <label className="label" htmlFor="grupo">Grupo destino</label>
          <select id="grupo" className="input" value={selectedChat} onChange={(e) => setSelectedChat(e.target.value)}>
            {status?.groupId && !groups.some((g) => g.id === status.groupId) && (
              <option value={status.groupId}>Grupo por defecto ({status.groupId})</option>
            )}
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name || "(sin nombre)"} — {g.id}
              </option>
            ))}
          </select>
        </div>

        {/* Redactor con IA */}
        <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
          <label className="label" htmlFor="puntos">Redactar con IA (puntos o referencias)</label>
          <textarea
            id="puntos"
            rows={3}
            className="input"
            placeholder="p. ej.: recordar la quedada del sábado a las 19h en la plaza; llevar algo para compartir; si llueve se pasa al bar"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
          />
          <button type="button" className="btn btn-outline mt-2" onClick={onCompose} disabled={composeBusy}>
            <i className="ri-magic-line" /> {composeBusy ? "Redactando…" : "Redactar mensaje"}
          </button>
        </div>

        <div>
          <label className="label" htmlFor="mensaje">Mensaje</label>
          <textarea
            id="mensaje"
            rows={5}
            className="input"
            placeholder="Escribe el mensaje (o redáctalo con IA arriba)…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
          />
        </div>

        {msg && <p className="text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy || !selectedChat}>
          {busy ? "Enviando…" : "Enviar mensaje"}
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
