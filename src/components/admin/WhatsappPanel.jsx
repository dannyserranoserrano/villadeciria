import { useEffect, useState } from "react";
import {
  getWhatsappStatus,
  getWhatsappGroups,
  getWhatsappMessages,
  setupWhatsappWebhook,
  sendWhatsappMessage,
  sendWhatsappFiles,
  composeWhatsappMessage,
  forwardWhatsappMessage,
  deleteWhatsappMessage,
  clearWhatsappMessages,
} from "@/lib/media";
import { getCommunityLinks } from "@/lib/siteApi";

const STATUS_LABEL = {
  READY: { text: "Conectado", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  QR_REQUIRED: { text: "Esperando vinculación (QR/código)", cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  AUTHENTICATING: { text: "Autenticando…", cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  INITIALIZING: { text: "Iniciando…", cls: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
  DISCONNECTED: { text: "Desconectado", cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" },
};

// Panel de WhatsApp (estado, grupos, redactar con IA, enviar, últimos mensajes).
export default function WhatsappPanel() {
  const [status, setStatus] = useState(null);
  const [groups, setGroups] = useState([]);
  const [linked, setLinked] = useState([]);
  const [selectedChat, setSelectedChat] = useState("");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [points, setPoints] = useState("");
  const [composeBusy, setComposeBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [forwardId, setForwardId] = useState(null);
  const [forwardChats, setForwardChats] = useState([]);
  const [forwardBusy, setForwardBusy] = useState(false);
  const [listMsg, setListMsg] = useState("");
  const [listError, setListError] = useState("");
  const [files, setFiles] = useState([]);

  const fmtSize = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
  const onPickFiles = (e) => {
    setFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };
  const removeFile = (i) => setFiles((xs) => xs.filter((_, j) => j !== i));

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
  const loadLinked = () =>
    getCommunityLinks()
      .then((ls) => setLinked((Array.isArray(ls) ? ls : []).filter((l) => l.chat_id)))
      .catch(() => {});

  useEffect(() => {
    loadStatus();
    loadGroups();
    loadLinked();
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
    if (!text.trim() && !files.length) {
      setError("Escribe un mensaje o adjunta un archivo.");
      return;
    }
    setBusy(true);
    const g = groups.find((x) => x.id === selectedChat);
    try {
      if (files.length) {
        const r = await sendWhatsappFiles(text, selectedChat || undefined, files);
        setMsg(`Enviado${g ? ` a «${g.name || g.id}»` : ""}: ${r.sent} archivo(s).`);
        if (r.errors?.length) {
          setError(r.errors.map((x) => `${x.name}: ${x.error}`).join(" · "));
        }
      } else {
        await sendWhatsappMessage(text, selectedChat || undefined);
        setMsg(`Mensaje enviado${g ? ` a «${g.name || g.id}»` : ""}.`);
      }
      setText("");
      setFiles([]);
      loadMessages();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const openForward = (m) => {
    setListMsg("");
    setListError("");
    setForwardChats([]);
    setForwardId((cur) => (cur === m.id ? null : m.id));
  };

  const toggleForwardChat = (id) => {
    setForwardChats((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  };

  const onForward = async (m) => {
    setListMsg("");
    setListError("");
    setForwardBusy(true);
    try {
      const r = await forwardWhatsappMessage(m.id, forwardChats);
      const fallos = r.errors?.length || 0;
      setListMsg(`Reenviado a ${r.sent} grupo${r.sent === 1 ? "" : "s"}${fallos ? `; ${fallos} fallo(s)` : ""}.`);
      if (fallos) setListError(r.errors.map((e) => e.error).join(" · "));
      setForwardId(null);
      setForwardChats([]);
      loadMessages();
    } catch (e) {
      setListError(e.message);
    } finally {
      setForwardBusy(false);
    }
  };

  const onDeleteMessage = async (m) => {
    if (!window.confirm("¿Borrar este mensaje de la lista?")) return;
    setListMsg("");
    setListError("");
    try {
      await deleteWhatsappMessage(m.id);
      setMessages((xs) => xs.filter((x) => x.id !== m.id));
      if (forwardId === m.id) setForwardId(null);
      setListMsg("Mensaje borrado.");
    } catch (e) {
      setListError(e.message);
    }
  };

  const onClearMessages = async () => {
    if (!messages.length) return;
    if (!window.confirm("¿Borrar todos los mensajes de la lista? Esta acción no se puede deshacer.")) return;
    setListMsg("");
    setListError("");
    try {
      await clearWhatsappMessages();
      setMessages([]);
      setForwardId(null);
      setListMsg("Lista vaciada.");
    } catch (e) {
      setListError(e.message);
    }
  };

  const badge = status?.status ? STATUS_LABEL[status.status] : null;

  // Grupos enlazados (Comunidad) + grupos de la cuenta.
  const options = [];
  const seen = new Set();
  for (const l of linked) {
    if (l.chat_id && !seen.has(l.chat_id)) {
      options.push({ id: l.chat_id, name: l.name || l.chat_id, linked: true });
      seen.add(l.chat_id);
    }
  }
  for (const g of groups) {
    if (g.id && !seen.has(g.id)) {
      options.push({ id: g.id, name: g.name || "(sin nombre)" });
      seen.add(g.id);
    }
  }
  const forwardOptions = [...options];
  if (status?.groupId && !seen.has(status.groupId)) {
    forwardOptions.unshift({ id: status.groupId, name: `Grupo por defecto (${status.groupId})` });
  }

  return (
    <div className="space-y-4">
      {/* Estado */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4 dark:border-gray-700">
        <div>
          <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Estado</div>
          <div className="mt-1 flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${badge?.cls || "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"}`}>
              {badge?.text || (status?.configured === false ? "Sin configurar" : "—")}
            </span>
            {status?.phone && <span className="text-sm text-gray-500 dark:text-gray-400">{status.phone}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline" onClick={loadStatus}>
            <i className="ri-refresh-line" /> Actualizar
          </button>
          <button type="button" className="btn btn-outline" onClick={onSetup}>
            <i className="ri-link" /> Activar recepción
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onClearMessages}
            disabled={!messages.length}
            title="Borrar todos los mensajes de la lista"
          >
            <i className="ri-delete-bin-6-line" /> Limpiar lista
          </button>
        </div>
      </div>

      {/* Enviar */}
      <form onSubmit={onSend} className="space-y-4 rounded-lg border border-gray-200 p-4 dark:border-gray-700">
        <div>
          <label className="label" htmlFor="wa-grupo">Grupo destino</label>
          <select id="wa-grupo" className="input" value={selectedChat} onChange={(e) => setSelectedChat(e.target.value)}>
            {status?.groupId && !seen.has(status.groupId) && (
              <option value={status.groupId}>Grupo por defecto ({status.groupId})</option>
            )}
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
                {o.linked ? " (enlazado)" : ""} — {o.id}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
          <label className="label" htmlFor="wa-puntos">Redactar con IA (puntos o referencias)</label>
          <textarea
            id="wa-puntos"
            rows={3}
            className="input"
            placeholder="p. ej.: quedada del sábado a las 19h en la plaza; llevar algo para compartir; si llueve, al bar"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
          />
          <button type="button" className="btn btn-outline mt-2" onClick={onCompose} disabled={composeBusy}>
            <i className="ri-magic-line" /> {composeBusy ? "Redactando…" : "Redactar mensaje"}
          </button>
        </div>

        <div>
          <label className="label" htmlFor="wa-mensaje">Mensaje</label>
          <textarea
            id="wa-mensaje"
            rows={4}
            className="input"
            placeholder="Escribe el mensaje (o redáctalo con IA arriba)…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="wa-files">Adjuntos (opcional)</label>
          <input id="wa-files" type="file" multiple className="input" onChange={onPickFiles} />
          <p className="mt-1 text-xs text-gray-400">Máximo 5 archivos de 25 MB cada uno (imágenes, vídeos, audio o documentos).</p>
          {files.length > 0 && (
            <ul className="mt-2 space-y-1">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="flex min-w-0 items-center gap-1">
                    <i className="ri-attachment-line shrink-0" />
                    <span className="truncate">{f.name}</span>
                    <span className="shrink-0 text-xs text-gray-400">({fmtSize(f.size)})</span>
                  </span>
                  <button
                    type="button"
                    className="shrink-0 text-red-600 hover:text-red-700 dark:text-red-400"
                    onClick={() => removeFile(i)}
                    title="Quitar adjunto"
                  >
                    <i className="ri-close-line" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {msg && <p className="text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={busy || !selectedChat || (!text.trim() && !files.length)}
        >
          {busy ? "Enviando…" : files.length ? "Enviar archivos" : "Enviar mensaje"}
        </button>
      </form>

      {/* Últimos mensajes (plegado) */}
      <details className="rounded-lg border border-gray-200 dark:border-gray-700">
        <summary className="cursor-pointer px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300">
          Últimos mensajes ({messages.length})
        </summary>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {(listMsg || listError) && (
            <div className="px-4 py-2 text-sm">
              {listMsg && <p className="text-emerald-600 dark:text-emerald-400">{listMsg}</p>}
              {listError && <p className="text-red-600 dark:text-red-400">{listError}</p>}
            </div>
          )}
          {messages.length === 0 && (
            <p className="p-4 text-sm text-gray-500 dark:text-gray-400">No hay mensajes guardados.</p>
          )}
          {messages.slice(0, 20).map((m) => (
            <div key={m.id} className="p-3">
              <div className="flex gap-3">
                <i className={`ri-${m.direction === "out" ? "arrow-right-up-line text-primary" : "whatsapp-line text-emerald-600"} mt-0.5 text-lg`} />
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

              <div className="mt-2 flex flex-wrap items-center justify-end gap-2 pl-7">
                <button
                  type="button"
                  className="btn btn-outline px-2 py-1 text-xs"
                  onClick={() => openForward(m)}
                >
                  <i className="ri-share-forward-line" /> {forwardId === m.id ? "Cerrar" : "Reenviar"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline px-2 py-1 text-xs text-red-600 dark:text-red-400"
                  onClick={() => onDeleteMessage(m)}
                >
                  <i className="ri-delete-bin-line" /> Borrar
                </button>
              </div>

              {forwardId === m.id && (
                <div className="mt-2 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Reenviar a:</p>
                  {forwardOptions.length === 0 ? (
                    <p className="mt-1 text-xs text-gray-400">No hay grupos disponibles.</p>
                  ) : (
                    <div className="mt-1 grid gap-1 sm:grid-cols-2">
                      {forwardOptions.map((o) => (
                        <label key={o.id} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                          <input
                            type="checkbox"
                            checked={forwardChats.includes(o.id)}
                            onChange={() => toggleForwardChat(o.id)}
                          />
                          <span className="truncate">
                            {o.name}
                            {o.linked ? " (enlazado)" : ""}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-primary px-3 py-1 text-xs"
                      onClick={() => onForward(m)}
                      disabled={!forwardChats.length || forwardBusy}
                    >
                      <i className="ri-send-plane-2-line" />{" "}
                      {forwardBusy ? "Enviando…" : `Reenviar${forwardChats.length ? ` (${forwardChats.length})` : ""}`}
                    </button>
                    <button type="button" className="btn btn-outline px-3 py-1 text-xs" onClick={() => setForwardId(null)}>
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
