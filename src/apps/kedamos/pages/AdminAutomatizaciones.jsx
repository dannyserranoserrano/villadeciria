import { useEffect, useState } from "react";
import {
  getAutomations,
  updateAutomation,
  createAutomation,
  deleteAutomation,
  runAutomation,
  getAutomationRuns,
  getWhatsappGroups,
  getWhatsappStatus,
} from "@/lib/media";
import { getCommunityLinks } from "@/lib/siteApi";
import { AUTOMATION_ICONS } from "@/apps/web/config";
import useFlash from "@/lib/useFlash";
import Flash from "@/components/admin/Flash";
import IconPicker from "@/components/admin/IconPicker";
import BackButton from "@/components/layout/BackButton";

const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const CHANNELS = [
  { id: "whatsapp", label: "WhatsApp (grupo)", icon: "ri-whatsapp-line" },
  { id: "facebook", label: "Facebook", icon: "ri-facebook-fill" },
  { id: "instagram", label: "Instagram", icon: "ri-instagram-line" },
  { id: "email", label: "Correo", icon: "ri-mail-line" },
];
const SCHEDULES = [
  { id: "once", label: "Una vez" },
  { id: "daily", label: "Cada día" },
  { id: "weekly", label: "Cada semana" },
  { id: "custom_days", label: "Días personalizados" },
];
const TRIGGERS = [
  { id: "", label: "Tiempo (programado)" },
  { id: "new_event", label: "Nuevo evento" },
  { id: "new_activity", label: "Nueva actividad" },
  { id: "new_gallery", label: "Nueva imagen en la galería" },
  { id: "new_neighbor", label: "Nuevo vecino por el mundo" },
  { id: "new_poll", label: "Nueva encuesta" },
  { id: "new_chat_message", label: "Nuevo mensaje en el chat" },
  { id: "new_reservation", label: "Nueva inscripción a un evento" },
  { id: "new_report", label: "Nuevo reporte de contenido" },
  { id: "new_lottery_offer", label: "Nueva oferta de lotería" },
  { id: "new_lottery_entry", label: "Nueva participación en lotería" },
];
const SAMPLE_CONTEXT = {
  new_event: "- Evento: Fiesta de ejemplo (2026-11-15 18:00) — Precio: Gratis",
  new_activity: "- Actividad: Senderismo por el castillo — Ruta guiada",
  new_gallery: "- Imagen: Portada del pueblo (https://villadeciria.com/media-img/ejemplo.webp)",
  new_neighbor: "- Vecino: Ana (Madrid) — Un saludo desde la capital",
  new_poll: "- Encuesta: ¿Qué te gusta más de Ciria?",
  new_chat_message: "- Mensaje: Hola a todos, ¿hay alguien por ahí?",
  new_reservation: "- Inscripción: Juan se ha apuntado a «Fiesta de ejemplo»",
  new_report: "- Reporte: imagen reportada en la galería",
  new_lottery_offer: "- Oferta de lotería: Número 42 (5 €)",
  new_lottery_entry: "- Participación: María pide 2 números",
};
const TRIGGER_LABEL = Object.fromEntries(TRIGGERS.map((t) => [t.id, t.label]));
const ACTIONS = [
  { id: "", label: "Genérica (texto / IA)" },
  { id: "weather", label: "Saludo diario + tiempo" },
  { id: "backup", label: "Copia de seguridad" },
  { id: "lottery_digest", label: "Resumen diario de lotería" },
  { id: "social_report", label: "Informe semanal de redes" },
  { id: "auto_publish", label: "Publicación diaria en redes" },
  { id: "event_reminder", label: "Aviso de evento próximo" },
  { id: "event_inscritos", label: "Resumen de inscritos" },
];
const NETWORKS = [
  { id: "facebook", label: "Facebook", icon: "ri-facebook-fill" },
  { id: "instagram", label: "Instagram", icon: "ri-instagram-line" },
];
const TYPE_LABELS = {
  events: "Nuevos eventos",
  activities: "Nuevas actividades",
  gallery: "Nuevas galerías",
  reminders: "Recordatorios",
};
// Qué campos aplican a cada automatización del sistema.
const BUILTIN = {
  daily_weather: { whatsapp: true, hour: true, minutes: true },
  event_reminder: { whatsapp: true, minutesBefore: true },
  gallery_notify: { whatsapp: true },
  whatsapp_notify_group: { whatsapp: true, types: ["events", "activities", "gallery"] },
  email_notify: { types: ["events", "activities", "gallery", "reminders"] },
  social_report: { day: true, hour: true, minutes: true },
  auto_publish: { hour: true, minutes: true, networks: true, image: true },
  lottery_digest: { hour: true, minutes: true },
  db_backup: { day: true, hour: true, minutes: true },
};

const emptyForm = {
  label: "",
  channel: "whatsapp",
  channels: ["whatsapp"],
  target: "",
  content_mode: "manual",
  prompt: "",
  text: "",
  image_url: "",
  icon: "ri-robot-2-line",
  schedule: "daily",
  trigger: "",
  action_type: "",
  group: true,
  recipients: [],
  custom_email: "",
  end_at: "",
  hour: "10",
  minutes: "0",
  day: "1",
  days: [],
  run_at: "",
  enabled: true,
  networks: ["facebook", "instagram"],
  imageMode: "random",
  types: { events: true, activities: true, gallery: true, reminders: true },
};

function typesFor(key, cfg = {}) {
  const keys = BUILTIN[key]?.types || ["events", "activities", "gallery", "reminders"];
  return Object.fromEntries(keys.map((k) => [k, cfg[k] !== false]));
}

export default function AdminAutomatizaciones() {
  const [rows, setRows] = useState([]);
  const [groups, setGroups] = useState([]);
  const [open, setOpen] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingKey, setEditingKey] = useState(null);
  const [editingBuiltin, setEditingBuiltin] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const { msg, error, setMsg, setError, reset } = useFlash();
  const [busy, setBusy] = useState("");
  const [runs, setRuns] = useState({});

  const load = () => getAutomations().then(setRows).catch((e) => setError(e.message));

  const loadRuns = (key) =>
    getAutomationRuns(key)
      .then((rows) => setRuns((m) => ({ ...m, [key]: Array.isArray(rows) ? rows : [] })))
      .catch(() => {});

  useEffect(() => {
    load();
    (async () => {
      try {
        const [g, links, st] = await Promise.all([
          getWhatsappGroups().catch(() => []),
          getCommunityLinks().catch(() => []),
          getWhatsappStatus().catch(() => null),
        ]);
        const seen = new Set();
        const opts = [];
        const nameOf = (id) =>
          (g || []).find((x) => x.id === id)?.name || (links || []).find((x) => x.chat_id === id)?.name || null;
        if (st?.groupId) {
          opts.push({ id: st.groupId, name: nameOf(st.groupId) || "Grupo por defecto" });
          seen.add(st.groupId);
        }
        for (const l of links || []) {
          if (l.chat_id && !seen.has(l.chat_id)) {
            opts.push({ id: l.chat_id, name: l.name || l.chat_id });
            seen.add(l.chat_id);
          }
        }
        for (const gr of g || []) {
          if (gr.id && !seen.has(gr.id)) {
            opts.push({ id: gr.id, name: gr.name || gr.id });
            seen.add(gr.id);
          }
        }
        setGroups(opts);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const openNew = () => {
    setEditingKey(null);
    setEditingBuiltin(null);
    setForm(emptyForm);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openEdit = (a) => {
    const cfg = a.config || {};
    setEditingKey(a.key);
    setEditingBuiltin(a.kind === "custom" ? null : a.key);
    setForm({
      label: a.label || "",
      channel: a.channel || "whatsapp",
      channels: Array.isArray(a.channels) ? a.channels : (a.channel ? [a.channel] : []),
      target: a.target || "",
      content_mode: a.content_mode || "manual",
      prompt: a.prompt || "",
      text: a.text || "",
      image_url: a.image_url || "",
      icon: a.icon || "ri-robot-2-line",
      schedule: a.schedule || (a.day != null ? "weekly" : "daily"),
      trigger: a.trigger || "",
      action_type: a.action_type || "",
      group: a.config?.group !== false,
      recipients: Array.isArray(a.config?.recipients) ? a.config.recipients : (a.action_type === "lottery_digest" || a.action_type === "event_inscritos" ? ["organizer", "admin"] : []),
      custom_email: a.config?.custom_email || "",
      end_at: a.end_at ? new Date(a.end_at).toISOString().slice(0, 16) : "",
      hour: a.hour ?? "10",
      minutes: a.minutes ?? "0",
      day: a.day ?? "1",
      days: Array.isArray(a.days) ? a.days : (a.day != null ? [a.day] : []),
      run_at: a.run_at ? new Date(a.run_at).toISOString().slice(0, 16) : "",
      enabled: a.enabled !== false,
      networks: Array.isArray(cfg.networks) && cfg.networks.length ? cfg.networks : ["facebook", "instagram"],
      imageMode: cfg.image === "url" ? "url" : "random",
      types: typesFor(a.key, cfg),
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingKey(null);
    setEditingBuiltin(null);
    setForm(emptyForm);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    reset();
    if (!form.label.trim()) return setError("Ponle un nombre.");
    if (!editingBuiltin && form.schedule === "custom_days" && (!form.days || form.days.length === 0)) return setError("Elige al menos un día.");
    setBusy("form");
    try {
      if (editingBuiltin) {
        const m = BUILTIN[editingBuiltin] || {};
        const payload = { key: editingKey, label: form.label, enabled: form.enabled, icon: form.icon || null };
        if (m.whatsapp) payload.target = form.target || null;
        if (m.hour) payload.hour = form.hour === "" ? null : Number(form.hour);
        if (m.minutes || m.minutesBefore) payload.minutes = form.minutes === "" ? null : Number(form.minutes);
        if (m.day) payload.day = form.day === "" ? null : Number(form.day);
        if (m.networks || m.image) {
          payload.config = {
            networks: form.networks,
            image: form.imageMode,
            image_url: form.imageMode === "url" ? form.image_url : null,
          };
        }
        if (m.types) payload.config = Object.fromEntries(m.types.map((k) => [k, form.types[k]]));
        await updateAutomation(payload);
        setMsg("Automatización actualizada.");
      } else if (editingKey) {
        await updateAutomation({ key: editingKey, ...form, run_at: form.run_at || null });
        setMsg("Automatización actualizada.");
      } else {
        await createAutomation({ ...form });
        setMsg("Automatización creada.");
      }
      closeForm();
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const toggle = async (a) => {
    try {
      await updateAutomation({ key: a.key, enabled: !a.enabled });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const onDelete = async (a) => {
    if (!window.confirm(`¿Borrar la automatización «${a.label}»?`)) return;
    try {
      await deleteAutomation(a.key);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleOpen = (key) => {
    const next = open === key ? "" : key;
    setOpen(next);
    if (next) loadRuns(next);
  };

  const runNow = async (r, context = null) => {
    reset();
    setBusy(r.key);
    try {
      await runAutomation(r.key, context);
      setMsg("Ejecutada correctamente.");
      await loadRuns(r.key);
      load();
    } catch (e) {
      setError(e.message);
      await loadRuns(r.key);
    } finally {
      setBusy("");
    }
  };

  const m = editingBuiltin ? BUILTIN[editingBuiltin] || {} : null;

  const whenText = (r) => {
    if (r.kind !== "custom" && r.key === "event_reminder") return `${r.minutes ?? 10} minutos antes de cada evento`;
    if (r.kind !== "custom" && (r.key === "gallery_notify" || r.key === "whatsapp_notify_group")) return "cuando ocurra";
    if (r.action_type) return `${ACTIONS.find((a) => a.id === r.action_type)?.label || r.action_type}${r.end_at ? " (hasta " + new Date(r.end_at).toLocaleDateString("es-ES") + ")" : ""}`;
    if (r.trigger) return `Al crear: ${TRIGGER_LABEL[r.trigger] || r.trigger}${r.end_at ? " (hasta " + new Date(r.end_at).toLocaleDateString("es-ES") + ")" : ""}`;
    if (r.schedule === "once" && r.run_at) return new Date(r.run_at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" });
    if (r.schedule === "custom_days" && Array.isArray(r.days) && r.days.length && r.hour != null) {
      const hh = String(r.hour).padStart(2, "0");
      const mm = String(r.minutes ?? 0).padStart(2, "0");
      return `${r.days.map((d) => DAYS[d]).join(", ")} a las ${hh}:${mm}`;
    }
    if (r.hour != null) {
      const hh = String(r.hour).padStart(2, "0");
      const mm = String(r.minutes ?? 0).padStart(2, "0");
      return `${r.day != null && r.schedule === "weekly" ? `${DAYS[r.day]} ` : "Cada día "}a las ${hh}:${mm}`;
    }
    return "";
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Automatizaciones</h1>
        <button type="button" className="btn btn-primary" onClick={() => (showForm ? closeForm() : openNew())}>
          <i className="ri-add-line" /> Nueva automatización
        </button>
      </div>
      <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400">
        Todo lo que se envía o publica solo. Pulsa una para ver el detalle, o edítala.
      </p>
      <Flash msg={msg} error={error} />

      {showForm && (
        <form onSubmit={onSubmit} className="card mb-6 space-y-4 p-6">
          <h2 className="text-lg">
            {editingKey ? "Editar automatización" : "Nueva automatización"}
            {editingBuiltin && <span className="ml-2 text-sm font-normal text-gray-400">(del sistema)</span>}
          </h2>

          <div>
            <label className="label" htmlFor="a-label">Nombre</label>
            <input id="a-label" className="input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          </div>

          <div>
            <label className="label">Icono</label>
            <IconPicker
              icons={AUTOMATION_ICONS}
              value={form.icon}
              onChange={(icon) => setForm({ ...form, icon })}
              label="Icono de la automatización"
            />
          </div>

          {!editingBuiltin && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Canales (puedes marcar varios)</label>
                <div className="flex flex-wrap gap-3">
                  {CHANNELS.map((c) => (
                    <label key={c.id} className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200">
                      <input
                        type="checkbox"
                        checked={form.channels.includes(c.id)}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            channels: e.target.checked ? [...f.channels, c.id] : f.channels.filter((x) => x !== c.id),
                            channel: e.target.checked ? (f.channels[0] || c.id) : (f.channels.filter((x) => x !== c.id)[0] || ""),
                          }))
                        }
                      />
                      <i className={`${c.icon} text-lg text-primary`} /> {c.label}
                    </label>
                  ))}
                </div>
                {form.channels.length === 0 && <p className="mt-1 text-xs text-gray-500">Sin canales no se enviará ningún mensaje (útil para copias de seguridad).</p>}
              </div>

            </div>
          )}

          {((!editingBuiltin && form.channel === "whatsapp") || m?.whatsapp) && (
            <div>
              <label className="label" htmlFor="a-target">Grupo</label>
              <select id="a-target" className="input" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })}>
                <option value="">— Grupo por defecto —</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name} — {g.id}</option>
                ))}
              </select>
            </div>
          )}

          {m?.networks && (
            <div>
              <label className="label">Redes donde publicar</label>
              <div className="flex flex-wrap gap-4 text-sm">
                {NETWORKS.map((n) => (
                  <label key={n.id} className="inline-flex items-center gap-2 text-gray-700 dark:text-gray-200">
                    <input
                      type="checkbox"
                      checked={form.networks.includes(n.id)}
                      onChange={(e) => setForm((f) => ({ ...f, networks: e.target.checked ? [...f.networks, n.id] : f.networks.filter((x) => x !== n.id) }))}
                    />
                    <i className={`${n.icon} text-primary`} /> {n.label}
                  </label>
                ))}
              </div>
            </div>
          )}

          {m?.image && (
            <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
              <label className="label">Imagen a publicar</label>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="inline-flex items-center gap-2">
                  <input type="radio" checked={form.imageMode === "random"} onChange={() => setForm({ ...form, imageMode: "random" })} /> Aleatoria de la galería
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="radio" checked={form.imageMode === "url"} onChange={() => setForm({ ...form, imageMode: "url" })} /> URL concreta
                </label>
              </div>
              {form.imageMode === "url" && (
                <input className="input mt-2" placeholder="https://villadeciria.com/media-img/…" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
              )}
            </div>
          )}

          {m?.types && (
            <div>
              <label className="label">{m?.whatsapp ? "Avisos a publicar en el grupo" : "Avisos a enviar por correo"}</label>
              <div className="flex flex-wrap gap-4 text-sm">
                {m.types.map((k) => (
                  <label key={k} className="inline-flex items-center gap-2 text-gray-700 dark:text-gray-200">
                    <input type="checkbox" checked={form.types[k]} onChange={(e) => setForm((f) => ({ ...f, types: { ...f.types, [k]: e.target.checked } }))} /> {TYPE_LABELS[k] || k}
                  </label>
                ))}
              </div>
            </div>
          )}

          {!editingBuiltin && (
            <>
              <div>
                <label className="label">Contenido</label>
                <div className="flex flex-wrap gap-4 text-sm">
                  <label className="inline-flex items-center gap-2">
                    <input type="radio" checked={form.content_mode === "manual"} onChange={() => setForm({ ...form, content_mode: "manual" })} /> Manual
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input type="radio" checked={form.content_mode === "ai"} onChange={() => setForm({ ...form, content_mode: "ai" })} /> Con IA
                  </label>
                </div>
              </div>
              {form.content_mode === "manual" ? (
                <div>
                  <label className="label" htmlFor="a-text">Texto</label>
                  <textarea id="a-text" rows={3} className="input" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
                </div>
              ) : (
                <div>
                  <label className="label" htmlFor="a-prompt">Tema o puntos (para la IA)</label>
                  <textarea id="a-prompt" rows={3} className="input" value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />
                </div>
              )}
              {!m?.image && (
                <div>
                  <label className="label" htmlFor="a-img">Imagen (URL, opcional)</label>
                  <input id="a-img" className="input" placeholder="vacío en Instagram = foto al azar de la galería" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
                </div>
              )}
            </>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            {!editingBuiltin && (
              <div>
                <label className="label" htmlFor="a-action">Acción</label>
                <select
                  id="a-action"
                  className="input"
                  value={form.action_type}
                  onChange={(e) => {
                    const v = e.target.value;
                    setForm((f) => ({
                      ...f,
                      action_type: v,
                      minutes:
                        v === "event_reminder"
                          ? (f.minutes && Number(f.minutes) > 0 ? f.minutes : "15")
                          : v === "event_inscritos"
                            ? (f.minutes && Number(f.minutes) > 0 ? f.minutes : "1440")
                            : f.minutes,
                      recipients:
                        v === "lottery_digest" || v === "event_inscritos"
                          ? ["organizer", "admin"]
                          : (v === "social_report" ? ["admin"] : f.recipients),
                    }));
                  }}
                >
                  {ACTIONS.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500">«Genérica» envía el texto/IA por el canal elegido; las demás ejecutan su lógica especial.</p>
              </div>
            )}
            {!editingBuiltin && (
              <div>
                <label className="label" htmlFor="a-trigger">Disparador</label>
                <select id="a-trigger" className="input" value={form.trigger} onChange={(e) => setForm({ ...form, trigger: e.target.value })}>
                  {TRIGGERS.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500">«Tiempo» ejecuta según la frecuencia; un evento ejecuta al crearse algo nuevo.</p>
              </div>
            )}
            {!editingBuiltin && form.channels.includes("email") && (
              <div className="sm:col-span-3">
                <label className="label">Destinatarios del correo</label>
                <div className="flex flex-wrap gap-3">
                  {(form.action_type === "lottery_digest" || form.action_type === "event_inscritos") && (
                    <label className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200">
                      <input type="checkbox" checked={form.recipients.includes("organizer")} onChange={(e) => setForm((f) => ({ ...f, recipients: e.target.checked ? [...f.recipients, "organizer"] : f.recipients.filter((x) => x !== "organizer") }))} />
                      Organizador
                    </label>
                  )}
                  <label className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200">
                    <input type="checkbox" checked={form.recipients.includes("admin")} onChange={(e) => setForm((f) => ({ ...f, recipients: e.target.checked ? [...f.recipients, "admin"] : f.recipients.filter((x) => x !== "admin") }))} />
                    Administrador
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200">
                    <input type="checkbox" checked={form.recipients.includes("all")} onChange={(e) => setForm((f) => ({ ...f, recipients: e.target.checked ? [...f.recipients, "all"] : f.recipients.filter((x) => x !== "all") }))} />
                    Todos los suscriptores
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200">
                    <input type="checkbox" checked={form.recipients.includes("custom")} onChange={(e) => setForm((f) => ({ ...f, recipients: e.target.checked ? [...f.recipients, "custom"] : f.recipients.filter((x) => x !== "custom") }))} />
                    Correo personalizado
                  </label>
                </div>
                {form.recipients.includes("custom") && (
                  <input className="input mt-2" placeholder="correo@ejemplo.com" value={form.custom_email} onChange={(e) => setForm({ ...f, custom_email: e.target.value })} />
                )}
              </div>
            )}
            {!editingBuiltin && (
              <div>
                <label className="label" htmlFor="a-end">Repetir hasta (opcional)</label>
                <input id="a-end" type="datetime-local" className="input" value={form.end_at} onChange={(e) => setForm({ ...form, end_at: e.target.value })} />
              </div>
            )}
            {!editingBuiltin && (form.action_type === "event_reminder" || form.action_type === "event_inscritos") && (
              <div>
                <label className="label" htmlFor="a-min">Minutos antes del evento</label>
                <input id="a-min" type="number" min="1" max="10080" className="input" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} />
                <p className="mt-1 text-xs text-gray-500">Con cuánta antelación se ejecuta la acción.</p>
              </div>
            )}
            {!editingBuiltin && form.trigger && (
              <div className="flex items-center gap-2">
                <input id="a-group" type="checkbox" checked={form.group} onChange={(e) => setForm({ ...form, group: e.target.checked })} />
                <label htmlFor="a-group" className="text-sm text-gray-700 dark:text-gray-200">Agrupar avisos nuevos en un solo mensaje</label>
              </div>
            )}
            {!editingBuiltin && !form.trigger && form.action_type !== "event_reminder" && form.action_type !== "event_inscritos" && (
              <div>
                <label className="label" htmlFor="a-sched">Frecuencia</label>
                <select id="a-sched" className="input" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })}>
                  {SCHEDULES.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>
            )}
            {!editingBuiltin && !form.trigger && form.action_type !== "event_reminder" && form.action_type !== "event_inscritos" && form.schedule === "once" ? (
              <div className="sm:col-span-2">
                <label className="label" htmlFor="a-run">Fecha y hora</label>
                <input id="a-run" type="datetime-local" className="input" value={form.run_at} onChange={(e) => setForm({ ...form, run_at: e.target.value })} />
              </div>
            ) : (!editingBuiltin && !form.trigger && form.action_type !== "event_reminder" && form.action_type !== "event_inscritos" ? (
              <>
                {!editingBuiltin && form.schedule === "custom_days" && (
                  <div className="sm:col-span-3">
                    <label className="label">Días de la semana</label>
                    <div className="flex flex-wrap gap-3">
                      {DAYS.map((dd, i) => (
                        <label key={i} className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-200">
                          <input
                            type="checkbox"
                            checked={form.days.includes(i)}
                            onChange={(e) =>
                              setForm((f) => ({
                                ...f,
                                days: e.target.checked ? [...f.days, i] : f.days.filter((x) => x !== i),
                              }))
                            }
                          />
                          {dd}
                        </label>
                      ))}
                    </div>
                    {form.days.length === 0 && <p className="mt-1 text-xs text-red-600">Elige al menos un día.</p>}
                  </div>
                )}
                {((!editingBuiltin && form.schedule === "weekly") || m?.day) && (
                  <div>
                    <label className="label" htmlFor="a-day">Día</label>
                    <select id="a-day" className="input" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
                      {DAYS.map((dd, i) => (
                        <option key={i} value={i}>{dd}</option>
                      ))}
                    </select>
                  </div>
                )}
                {(!editingBuiltin || m?.hour) && (
                  <div>
                    <label className="label" htmlFor="a-hour">Hora</label>
                    <input id="a-hour" type="number" min="0" max="23" className="input" value={form.hour} onChange={(e) => setForm({ ...form, hour: e.target.value })} />
                  </div>
                )}
                {(!editingBuiltin || m?.minutes || m?.minutesBefore) && (
                  <div>
                    <label className="label" htmlFor="a-min">{m?.minutesBefore ? "Minutos antes" : "Minutos"}</label>
                    <input id="a-min" type="number" min={m?.minutesBefore ? 1 : 0} max={m?.minutesBefore ? 1440 : 59} className="input" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} />
                  </div>
                )}
              </>
            ) : null)}
          </div>

          {editingBuiltin && (
            <p className="text-xs text-gray-400">
              Automatización del sistema: puedes cambiar lo que aplica; el resto es fijo.
            </p>
          )}

          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={busy === "form"}>
              {busy === "form" ? "Guardando…" : editingKey ? "Guardar cambios" : "Crear automatización"}
            </button>
            {editingKey && <button type="button" className="btn btn-outline" onClick={closeForm}>Cancelar</button>}
          </div>
        </form>
      )}

      <div className="space-y-3">
        {rows.map((r) => {
          const ch = CHANNELS.find((c) => c.id === r.channel);
          const expanded = open === r.key;
          const detail =
            r.kind === "custom"
              ? `${ch?.label || r.channel} · ${r.content_mode === "ai" ? "con IA" : "manual"}`
              : r.description;
          const when = whenText(r);
          return (
            <div key={r.key} className="card p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => toggleOpen(r.key)}>
                  <i className={expanded ? "ri-arrow-down-s-line text-gray-400" : "ri-arrow-right-s-line text-gray-400"} />
                  <i className={`${r.icon || ch?.icon || "ri-robot-2-line"} text-primary`} />
                  <span className="truncate font-medium text-gray-800 dark:text-gray-100">{r.label}</span>
                </button>
                <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input type="checkbox" checked={r.enabled !== false} onChange={() => toggle(r)} />
                    <span className="text-xs text-gray-500 dark:text-gray-400">{r.enabled !== false ? "Activa" : "Inactiva"}</span>
                  </label>
                  <button
                    type="button"
                    className="btn btn-outline btn-compact"
                    title="Editar automatización"
                    aria-label="Editar automatización"
                    onClick={() => openEdit(r)}
                  >
                    <i className="ri-edit-line" aria-hidden="true" />
                    <span className="hidden md:inline">Editar</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-compact"
                    title="Borrar automatización"
                    aria-label="Borrar automatización"
                    onClick={() => onDelete(r)}
                  >
                    <i className="ri-delete-bin-line" aria-hidden="true" />
                    <span className="hidden md:inline">Borrar</span>
                  </button>
                </div>
              </div>
              {expanded && (
                <div className="mt-3 border-t border-gray-100 pt-3 text-sm text-gray-600 dark:border-gray-800 dark:text-gray-300">
                  <p>{detail}</p>
                  {when && <p className="mt-1 text-xs text-gray-400">{when}</p>}
                  {r.target && <p className="mt-1 text-xs text-gray-400">Grupo: <span className="font-mono">{r.target}</span></p>}
                  {r.last_run && <p className="mt-1 text-xs text-gray-400">Última ejecución: {new Date(r.last_run).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {r.kind === "custom" && (
                      <>
                        <button type="button" className="btn btn-outline" disabled={busy === r.key} onClick={() => runNow(r)}>
                          <i className="ri-play-line" /> {busy === r.key ? "Enviando…" : "Ejecutar ahora"}
                        </button>
                        {r.trigger && (
                          <button
                            type="button"
                            className="btn btn-outline"
                            disabled={busy === r.key}
                            onClick={() => runNow(r, SAMPLE_CONTEXT[r.trigger] || "Datos de ejemplo")}
                            title="Envía un aviso de prueba con datos de ejemplo"
                          >
                            <i className="ri-test-tube-line" /> Probar con datos de ejemplo
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  {runs[r.key]?.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Últimas ejecuciones</p>
                      {runs[r.key].map((run) => (
                        <div key={run.id} className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(run.created_at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}
                          {" · "}
                          <span className={run.status === "ok" ? "text-green-600" : "text-red-600"}>
                            {run.status === "ok" ? "OK" : "Error"}
                          </span>
                          {run.manual ? " · prueba" : ""}
                          {run.error ? ` · ${run.error}` : ""}
                          {run.text ? ` · ${run.text.slice(0, 70)}…` : ""}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {rows.length === 0 && !error && <p className="text-gray-400">Cargando…</p>}
      </div>
    </div>
  );
}
