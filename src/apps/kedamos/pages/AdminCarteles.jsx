import { useEffect, useState } from "react";
import { analyzePoster, sendWhatsappMessage, uploadPoster } from "@/lib/media";
import { createEvent, listActivities } from "@/lib/api";
import { useAuth } from "@/lib/authContext";

export default function AdminCarteles() {
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [file, setFile] = useState(null);
  const [events, setEvents] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    listActivities().then((a) => setActivities(a || [])).catch(() => {});
  }, []);

  const onAnalyze = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");
    if (!file) return setError("Elige la imagen del cartel.");
    setBusy(true);
    try {
      const r = await analyzePoster(file);
      const acts = (r.events || []).map((ev) => ({
        ...ev,
        activityId: activities[0]?.id || "",
        price: "",
        signup_enabled: false,
      }));
      setEvents(acts);
      setNotice(r.notice || "");
      if (!acts.length) setMsg("No se han detectado actos. Prueba con una imagen más nítida.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const setEv = (i, patch) => setEvents((list) => list.map((ev, j) => (j === i ? { ...ev, ...patch } : ev)));
  const removeEv = (i) => setEvents((list) => list.filter((_, j) => j !== i));

  const copyNotice = () =>
    navigator.clipboard?.writeText(notice).then(() => setMsg("Aviso copiado.")).catch(() => {});
  const sendToGroup = async () => {
    if (!notice.trim()) return;
    if (!window.confirm("¿Enviar este aviso al grupo de WhatsApp del pueblo?")) return;
    setError("");
    setMsg("");
    try {
      await sendWhatsappMessage(notice);
      setMsg("Aviso enviado al grupo.");
    } catch (e) {
      setError(e.message);
    }
  };

  const publishToHome = async () => {
    if (!file) return setError("Vuelve a analizar el cartel para poder publicarlo.");
    setError("");
    setMsg("");
    const dates = (events || []).map((e) => e.date).filter(Boolean).sort();
    const until = dates.length ? dates[dates.length - 1] : "";
    try {
      await uploadPoster(file, (events && events[0]?.name) || "", until);
      setMsg(`Cartel publicado en la portada${until ? ` hasta el ${until}` : ""}.`);
    } catch (e) {
      setError(e.message);
    }
  };

  const onCreate = async () => {
    setMsg("");
    setError("");
    const valid = events.filter((ev) => ev.name && ev.date);
    if (!valid.length) return setError("Hacen falta al menos un nombre y una fecha.");
    setCreating(true);
    let ok = 0;
    try {
      for (const ev of valid) {
        try {
          const dateActivity = new Date(`${ev.date}T${ev.time || "12:00"}:00`).toISOString();
          const description = [ev.place ? `Lugar: ${ev.place}.` : "", ev.description || ""].join(" ").trim();
          await createEvent({
            activityId: Number(ev.activityId) || undefined,
            name: ev.name,
            description,
            dateActivity,
            userId: user?.id,
            price: ev.price,
            signupEnabled: ev.signup_enabled,
          });
          ok++;
        } catch (err) {
          setError(`${ev.name}: ${err.message}`);
        }
      }
      setMsg(`Eventos creados: ${ok}/${valid.length}.`);
      if (ok === valid.length) setEvents(null);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-3xl">Carteles</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Sube la foto de un cartel de fiestas y la IA extrae los actos (fecha, hora y lugar). Revísalos
        y créalos en el calendario de un clic.
      </p>
      {msg && <p className="mb-3 text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
      {error && <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

      <form onSubmit={onAnalyze} className="card space-y-4 p-6">
        <div>
          <label className="label" htmlFor="poster">Imagen del cartel</label>
          <input id="poster" type="file" accept="image/*" className="input" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          <i className="ri-scan-2-line" /> {busy ? "Analizando…" : "Analizar con IA"}
        </button>
      </form>

      {events && events.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 text-xl">Actos detectados</h2>
          <div className="space-y-3">
            {events.map((ev, i) => (
              <div key={i} className="card p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="label">Nombre</label>
                    <input className="input" value={ev.name} onChange={(e) => setEv(i, { name: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Fecha</label>
                    <input type="date" className="input" value={ev.date || ""} onChange={(e) => setEv(i, { date: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Hora</label>
                    <input type="time" className="input" value={ev.time || ""} onChange={(e) => setEv(i, { time: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Lugar</label>
                    <input className="input" value={ev.place || ""} onChange={(e) => setEv(i, { place: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Actividad</label>
                    <select className="input" value={ev.activityId} onChange={(e) => setEv(i, { activityId: e.target.value })}>
                      <option value="">— Sin categoría —</option>
                      {activities.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Precio (€)</label>
                    <input type="number" min="0" step="0.01" className="input" placeholder="vacío = Sin definir" value={ev.price || ""} onChange={(e) => setEv(i, { price: e.target.value })} />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 sm:col-span-2">
                    <input type="checkbox" checked={ev.signup_enabled !== false} onChange={(e) => setEv(i, { signup_enabled: e.target.checked })} />
                    Permitir inscripción (si no, es una actividad informativa: solo aviso)
                  </label>
                  <div className="sm:col-span-2">
                    <label className="label">Descripción</label>
                    <textarea rows={2} className="input" value={ev.description || ""} onChange={(e) => setEv(i, { description: e.target.value })} />
                  </div>
                </div>
                <button type="button" className="btn btn-outline mt-3" onClick={() => removeEv(i)}>
                  <i className="ri-delete-bin-line" /> Quitar
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-success mt-4" onClick={onCreate} disabled={creating}>
            <i className="ri-calendar-check-line" /> {creating ? "Creando…" : "Crear en el calendario"}
          </button>

          <div className="card mt-6 p-6">
            <h2 className="mb-2 text-lg">Aviso propuesto</h2>
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
              Texto sugerido por la IA para anunciar las fiestas. Edítalo y mándalo al grupo.
            </p>
            <textarea rows={4} className="input" value={notice} onChange={(e) => setNotice(e.target.value)} />
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline" onClick={copyNotice}>
                <i className="ri-file-copy-line" /> Copiar
              </button>
              <button type="button" className="btn btn-success" onClick={sendToGroup}>
                <i className="ri-whatsapp-line" /> Enviar al grupo
              </button>
            </div>
          </div>

          <div className="card mt-6 p-6">
            <h2 className="mb-2 text-lg">Cartel en la portada</h2>
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
              Publica esta imagen como cartel de la portada (se mostrará hasta la fecha de la celebración).
            </p>
            <button type="button" className="btn btn-primary" onClick={publishToHome}>
              <i className="ri-image-2-line" /> Publicar en la portada
            </button>
          </div>
        </>
      )}
    </div>
  );
}
