import { useEffect, useState } from "react";
import {
  getAutomations,
  updateAutomation,
  createAutomation,
  deleteAutomation,
  getWhatsappGroups,
  getWhatsappStatus,
} from "@/lib/media";
import { getCommunityLinks } from "@/lib/siteApi";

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
];
// Qué campos tiene sentido editar en cada automatización del sistema.
const BUILTIN = {
  daily_weather: { whatsapp: true, hour: true },
  event_reminder: { whatsapp: true, minutes: true },
  gallery_notify: { whatsapp: true },
  whatsapp_notify_group: { whatsapp: true },
  social_report: { hour: true, day: true },
  auto_publish: { hour: true },
  lottery_digest: { hour: true },
  db_backup: { hour: true, day: true },
};

const emptyForm = {
  label: "",
  channel: "whatsapp",
  target: "",
  content_mode: "manual",
  prompt: "",
  text: "",
  image_url: "",
  schedule: "daily",
  hour: "10",
  minutes: "0",
  day: "1",
  run_at: "",
  enabled: true,
};

export default function AdminAutomatizaciones() {
  const [rows, setRows] = useState([]);
  const [groups, setGroups] = useState([]);
  const [open, setOpen] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingKey, setEditingKey] = useState(null);
  const [editingBuiltin, setEditingBuiltin] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = () => getAutomations().then(setRows).catch((e) => setError(e.message));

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
        if (st?.groupId) {
          opts.push({ id: st.groupId, name: "Grupo por defecto" });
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
    setEditingKey(a.key);
    setEditingBuiltin(a.kind === "custom" ? null : a.key);
    setForm({
      label: a.label || "",
      channel: a.channel || "whatsapp",
      target: a.target || "",
      content_mode: a.content_mode || "manual",
      prompt: a.prompt || "",
      text: a.text || "",
      image_url: a.image_url || "",
      schedule: a.schedule || (a.day != null ? "weekly" : "daily"),
      hour: a.hour ?? "10",
      minutes: a.minutes ?? "0",
      day: a.day ?? "1",
      run_at: a.run_at ? new Date(a.run_at).toISOString().slice(0, 16) : "",
      enabled: a.enabled !== false,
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
    setMsg("");
    setError("");
    if (!form.label.trim()) return setError("Ponle un nombre.");
    setBusy("form");
    try {
      const payload = {
        label: form.label,
        hour: form.hour === "" ? null : Number(form.hour),
        minutes: form.minutes === "" ? null : Number(form.minutes),
        day: form.day === "" ? null : Number(form.day),
        enabled: form.enabled,
        target: form.target || null,
      };
      if (editingBuiltin) {
        await updateAutomation({ key: editingKey, ...payload });
        setMsg("Automatización actualizada.");
      } else {
        await (editingKey
          ? updateAutomation({ key: editingKey, ...payload, channel: form.channel, content_mode: form.content_mode, prompt: form.prompt, text: form.text, image_url: form.image_url, schedule: form.schedule, run_at: form.run_at || null })
          : createAutomation({ ...form }));
        setMsg(editingKey ? "Automatización actualizada." : "Automatización creada.");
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
      if (a.kind === "custom") await deleteAutomation(a.key);
      else {
        // Las del sistema se borran igual (dejan de ejecutarse).
        await deleteAutomation(a.key);
      }
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const meta = editingBuiltin ? BUILTIN[editingBuiltin] || {} : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Automatizaciones</h1>
        <button type="button" className="btn btn-primary" onClick={() => (showForm ? closeForm() : openNew())}>
          <i className="ri-add-line" /> Nueva automatización
        </button>
      </div>
      <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400">
        Todo lo que se envía o publica solo. Pulsa una para ver el detalle, o edítala.
      </p>
      {msg && <p className="mb-3 text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
      {error && <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {showForm && (
        <form onSubmit={onSubmit} className="card mb-6 space-y-4 p-6">
          <h2 className="text-lg">
            {editingKey ? "Editar automatización" : "Nueva automatización"}
            {editingBuiltin && <span className="ml-2 text-sm font-normal text-gray-400">(del sistema)</span>}
          </h2>

          <div>
            <label className="label" htmlFor="a-label">Nombre</label>
            <input id="a-label" className="input" placeholder="p. ej. Recordatorio mercadillo" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          </div>

          {!editingBuiltin && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="a-channel">Canal</label>
                <select id="a-channel" className="input" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
                  {CHANNELS.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
              {form.channel === "email" && (
                <div>
                  <label className="label" htmlFor="a-target-email">Correo destino</label>
                  <input id="a-target-email" className="input" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
                </div>
              )}
            </div>
          )}

          {((!editingBuiltin && form.channel === "whatsapp") || meta?.whatsapp) && (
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
              <div>
                <label className="label" htmlFor="a-img">Imagen (URL, opcional)</label>
                <input id="a-img" className="input" placeholder="vacío en Instagram = foto al azar de la galería" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
              </div>
            </>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            {!editingBuiltin && (
              <div>
                <label className="label" htmlFor="a-sched">Frecuencia</label>
                <select id="a-sched" className="input" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })}>
                  {SCHEDULES.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>
            )}
            {(!editingBuiltin && form.schedule === "once") ? (
              <div className="sm:col-span-2">
                <label className="label" htmlFor="a-run">Fecha y hora</label>
                <input id="a-run" type="datetime-local" className="input" value={form.run_at} onChange={(e) => setForm({ ...form, run_at: e.target.value })} />
              </div>
            ) : (
              <>
                {((!editingBuiltin && form.schedule === "weekly") || meta?.day) && (
                  <div>
                    <label className="label" htmlFor="a-day">Día</label>
                    <select id="a-day" className="input" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
                      {DAYS.map((dd, i) => (
                        <option key={i} value={i}>{dd}</option>
                      ))}
                    </select>
                  </div>
                )}
                {(!editingBuiltin || meta?.hour || meta?.minutes) && (
                  <div>
                    <label className="label" htmlFor="a-hour">Hora</label>
                    <input id="a-hour" type="number" min="0" max="23" className="input" value={form.hour} onChange={(e) => setForm({ ...form, hour: e.target.value })} />
                  </div>
                )}
                {(!editingBuiltin || meta?.minutes) && (
                  <div>
                    <label className="label" htmlFor="a-min">{meta?.minutes ? "Minutos antes" : "Minutos"}</label>
                    <input id="a-min" type="number" min="0" max={meta?.minutes ? 1440 : 59} className="input" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} />
                  </div>
                )}
              </>
            )}
          </div>

          {editingBuiltin && (
            <p className="text-xs text-gray-400">
              Automatización del sistema: su tipo y contenido son fijos; puedes cambiar el nombre, el
              grupo y el horario.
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
          const detail = r.kind === "custom"
            ? `${ch?.label || r.channel} · ${r.schedule === "once" ? "una vez" : r.schedule === "weekly" ? "semanal" : "diaria"} · ${r.content_mode === "ai" ? "con IA" : "manual"}`
            : r.description;
          const when = r.schedule === "once" && r.run_at
            ? new Date(r.run_at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })
            : r.hour != null
              ? `a las ${String(r.hour).padStart(2, "0")}:${String(r.minutes ?? 0).padStart(2, "0")}${r.day != null ? ` (${DAYS[r.day]})` : ""}`
              : "";
          return (
            <div key={r.key} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setOpen(expanded ? "" : r.key)}>
                  <i className={expanded ? "ri-arrow-down-s-line text-gray-400" : "ri-arrow-right-s-line text-gray-400"} />
                  {ch && <i className={`${ch.icon} text-primary`} />}
                  <span className="truncate font-medium text-gray-800 dark:text-gray-100">{r.label}</span>
                  {r.last_run && (
                    <span className="hidden text-xs text-gray-400 sm:inline">
                      · última {new Date(r.last_run).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}
                    </span>
                  )}
                </button>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input type="checkbox" checked={r.enabled !== false} onChange={() => toggle(r)} />
                    <span className="text-xs text-gray-500 dark:text-gray-400">{r.enabled !== false ? "Activa" : "Inactiva"}</span>
                  </label>
                  <button type="button" className="btn btn-outline" onClick={() => openEdit(r)}>
                    <i className="ri-edit-line" /> Editar
                  </button>
                  <button type="button" className="btn btn-danger" onClick={() => onDelete(r)}>
                    <i className="ri-delete-bin-line" /> Borrar
                  </button>
                </div>
              </div>
              {expanded && (
                <div className="mt-3 border-t border-gray-100 pt-3 text-sm text-gray-600 dark:border-gray-800 dark:text-gray-300">
                  <p>{detail}</p>
                  {when && <p className="mt-1 text-xs text-gray-400">{when}</p>}
                  {r.target && <p className="mt-1 text-xs text-gray-400">Grupo: <span className="font-mono">{r.target}</span></p>}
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
