import { useEffect, useState } from "react";
import { getAutomations, updateAutomation, createAutomation, deleteAutomation } from "@/lib/media";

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
  day: "1",
  run_at: "",
  enabled: true,
};

export default function AdminAutomatizaciones() {
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [editingKey, setEditingKey] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = () =>
    getAutomations()
      .then((a) => {
        setRows(a);
        setDraft(Object.fromEntries(a.map((x) => [x.key, { enabled: x.enabled, hour: x.hour, day: x.day, minutes: x.minutes, label: x.label }])));
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const set = (key, patch) => setDraft((d) => ({ ...d, [key]: { ...d[key], ...patch } }));

  const saveBuiltin = async (key) => {
    setMsg("");
    setError("");
    setBusy(key);
    try {
      const d = draft[key];
      await updateAutomation({
        key,
        label: d.label,
        enabled: d.enabled,
        hour: d.hour === "" || d.hour === null ? null : Number(d.hour),
        day: d.day === "" || d.day === null ? null : Number(d.day),
        minutes: d.minutes === "" || d.minutes === null ? null : Number(d.minutes),
      });
      setMsg("Guardado.");
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  const onEditCustom = (a) => {
    setEditingKey(a.key);
    setShowForm(true);
    setForm({
      label: a.label || "",
      channel: a.channel || "whatsapp",
      target: a.target || "",
      content_mode: a.content_mode || "manual",
      prompt: a.prompt || "",
      text: a.text || "",
      image_url: a.image_url || "",
      schedule: a.schedule || "daily",
      hour: a.hour ?? "10",
      day: a.day ?? "1",
      run_at: a.run_at ? new Date(a.run_at).toISOString().slice(0, 16) : "",
      enabled: a.enabled !== false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingKey(null);
    setForm(emptyForm);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");
    if (!form.label.trim()) return setError("Ponle un nombre.");
    setBusy("form");
    try {
      if (editingKey) {
        await updateAutomation({ key: editingKey, ...form });
        setMsg("Automatización actualizada.");
      } else {
        await createAutomation(form);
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Automatizaciones</h1>
        <button type="button" className="btn btn-primary" onClick={() => (showForm ? closeForm() : setShowForm(true))}>
          <i className="ri-add-line" /> Nueva automatización
        </button>
      </div>
      <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400">
        Todo lo que se envía o publica solo. Ajusta las que ya hay y crea las tuyas (mensajes o
        imágenes a WhatsApp, Facebook, Instagram o correo, manuales o con IA).
      </p>
      {msg && <p className="mb-3 text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
      {error && <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {showForm && (
        <form onSubmit={onSubmit} className="card mb-6 space-y-4 p-6">
          <h2 className="text-lg">{editingKey ? "Editar automatización" : "Nueva automatización"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="a-label">Nombre</label>
              <input id="a-label" className="input" placeholder="p. ej. Recordatorio mercadillo" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="a-channel">Canal</label>
              <select id="a-channel" className="input" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
                {CHANNELS.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          {(form.channel === "whatsapp" || form.channel === "email") && (
            <div>
              <label className="label" htmlFor="a-target">{form.channel === "whatsapp" ? "Grupo (id, termina en @g.us; vacío = grupo por defecto)" : "Correo destino"}</label>
              <input id="a-target" className="input" placeholder={form.channel === "whatsapp" ? "1203...@g.us" : "alguien@correo.com"} value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
            </div>
          )}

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
              <textarea id="a-prompt" rows={3} className="input" placeholder="p. ej. recordar el mercadillo del domingo y animar a participar" value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />
            </div>
          )}

          <div>
            <label className="label" htmlFor="a-img">Imagen (URL, opcional)</label>
            <input id="a-img" className="input" placeholder="https://villadeciria.com/media-img/... (vacío en Instagram = foto al azar de la galería)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="a-sched">Frecuencia</label>
              <select id="a-sched" className="input" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })}>
                {SCHEDULES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
            {form.schedule === "once" && (
              <div className="sm:col-span-2">
                <label className="label" htmlFor="a-run">Fecha y hora</label>
                <input id="a-run" type="datetime-local" className="input" value={form.run_at} onChange={(e) => setForm({ ...form, run_at: e.target.value })} />
              </div>
            )}
            {form.schedule === "weekly" && (
              <div>
                <label className="label" htmlFor="a-day">Día</label>
                <select id="a-day" className="input" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
                  {DAYS.map((dd, i) => (
                    <option key={i} value={i}>{dd}</option>
                  ))}
                </select>
              </div>
            )}
            {form.schedule !== "once" && (
              <div>
                <label className="label" htmlFor="a-hour">Hora</label>
                <input id="a-hour" type="number" min="0" max="23" className="input" value={form.hour} onChange={(e) => setForm({ ...form, hour: e.target.value })} />
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={busy === "form"}>
              {busy === "form" ? "Guardando…" : editingKey ? "Guardar cambios" : "Crear automatización"}
            </button>
            {editingKey && (
              <button type="button" className="btn btn-outline" onClick={closeForm}>Cancelar</button>
            )}
          </div>
        </form>
      )}

      <div className="space-y-3">
        {rows.map((r) => {
          const isCustom = r.kind === "custom";
          const d = draft[r.key] || { enabled: r.enabled, hour: r.hour, day: r.day };
          const hasHour = isCustom ? r.schedule !== "once" : ["daily_weather", "auto_publish", "social_report", "lottery_digest"].includes(r.key);
          const hasDay = isCustom ? r.schedule === "weekly" : r.key === "social_report";
          const ch = CHANNELS.find((c) => c.id === r.channel);
          return (
            <div key={r.key} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {isCustom ? (
                    <p className="font-medium text-gray-800 dark:text-gray-100">
                      {ch && <i className={`${ch.icon} mr-1 text-primary`} />}
                      {r.label}
                    </p>
                  ) : (
                    <input className="input" value={d.label ?? ""} onChange={(e) => set(r.key, { label: e.target.value })} />
                  )}
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {isCustom
                      ? `${ch?.label || r.channel} · ${r.schedule === "once" ? "una vez" : r.schedule === "weekly" ? "semanal" : "diaria"} · ${r.content_mode === "ai" ? "con IA" : "manual"}`
                      : r.description}
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isCustom ? r.enabled !== false : d.enabled}
                    onChange={(e) => {
                      if (isCustom) toggle(r);
                      else set(r.key, { enabled: e.target.checked });
                    }}
                  />
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    {(isCustom ? r.enabled !== false : d.enabled) ? "Activa" : "Inactiva"}
                  </span>
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-end gap-3">
                {hasHour && !isCustom && (
                  <div>
                    <label className="label" htmlFor={`h-${r.key}`}>Hora</label>
                    <input id={`h-${r.key}`} type="number" min="0" max="23" className="input w-24" value={d.hour ?? ""} onChange={(e) => set(r.key, { hour: e.target.value })} />
                  </div>
                )}
                {hasDay && !isCustom && (
                  <div>
                    <label className="label" htmlFor={`d-${r.key}`}>Día</label>
                    <select id={`d-${r.key}`} className="input" value={d.day ?? ""} onChange={(e) => set(r.key, { day: e.target.value })}>
                      {DAYS.map((dd, i) => (
                        <option key={i} value={i}>{dd}</option>
                      ))}
                    </select>
                  </div>
                )}
                {r.key === "event_reminder" && (
                  <div>
                    <label className="label" htmlFor={`m-${r.key}`}>Minutos antes</label>
                    <input id={`m-${r.key}`} type="number" min="1" max="1440" className="input w-28" value={d.minutes ?? ""} onChange={(e) => set(r.key, { minutes: e.target.value })} />
                  </div>
                )}
                {!isCustom ? (
                  <button type="button" className="btn btn-primary" onClick={() => saveBuiltin(r.key)} disabled={busy === r.key}>
                    {busy === r.key ? "Guardando…" : "Guardar"}
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn btn-outline" onClick={() => onEditCustom(r)}>
                      <i className="ri-edit-line" /> Editar
                    </button>
                    <button type="button" className="btn btn-danger" onClick={() => onDelete(r)}>Borrar</button>
                  </>
                )}
              </div>
            </div>
          );
        })}
        {rows.length === 0 && !error && <p className="text-gray-400">Cargando…</p>}
      </div>
    </div>
  );
}
