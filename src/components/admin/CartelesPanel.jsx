import { useEffect, useState } from "react";
import { analyzePoster, sendWhatsappMessage, uploadPoster, uploadImageDirect, createSocialPost, publishSocialPost } from "@/lib/media";
import { createEvent, listActivities } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import useFlash from "@/lib/useFlash";
import Flash from "@/components/admin/Flash";

// Análisis de carteles con IA (antes página propia; ahora dentro de Portada).
export default function CartelesPanel() {
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [events, setEvents] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [socialBusy, setSocialBusy] = useState("");
  const [posterUrl, setPosterUrl] = useState(null);
  const { msg, error, setMsg, setError, reset } = useFlash();

  useEffect(() => {
    listActivities().then((a) => setActivities(a || [])).catch(() => {});
  }, []);

  const onAnalyze = async (e) => {
    e.preventDefault();
    reset();
    if (!file) return setError("Elige la imagen del cartel.");
    setBusy(true);
    try {
      const r = await analyzePoster(file);
      const acts = (r.events || []).map((ev) => ({
        ...ev,
        activityId: activities[0]?.id || "",
        price: ev.price ?? "",
        signup_enabled: false,
      }));
      setTitle(r.title || "");
      setEvents(acts);
      setNotice(r.notice || "");
      setPosterUrl(null);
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
    reset();
    try {
      await sendWhatsappMessage(notice);
      setMsg("Aviso enviado al grupo.");
    } catch (e) {
      setError(e.message);
    }
  };

  const publishToHome = async () => {
    if (!file) return setError("Vuelve a analizar el cartel para poder publicarlo.");
    reset();
    const dates = (events || []).map((e) => e.date).filter(Boolean).sort();
    const until = dates.length ? dates[dates.length - 1] : "";
    try {
      await uploadPoster(file, title || (events && events[0]?.name) || "", until);
      setMsg(`Cartel publicado en la portada${until ? ` hasta el ${until}` : ""}.`);
    } catch (e) {
      setError(e.message);
    }
  };

  const publishSocial = async (network) => {
    if (!file) return setError("Vuelve a analizar el cartel para poder publicarlo.");
    if (!notice.trim()) return setError("El aviso (texto) está vacío.");
    reset();
    setSocialBusy(network);
    try {
      let url = posterUrl;
      if (!url) {
        const up = await uploadImageDirect(file, "posters");
        url = up.url;
        setPosterUrl(url);
      }
      const created = await createSocialPost({ network, body: notice, image_url: url });
      const id = created?.post?.id;
      if (!id) throw new Error("No se pudo crear la publicación.");
      const r = await publishSocialPost(id);
      const label = network === "instagram" ? "Instagram" : "Facebook";
      setMsg(r.auto ? `Cartel publicado en ${label} ✅` : `Marcado como publicado en ${label}.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSocialBusy("");
    }
  };

  const onCreate = async () => {
    reset();
    const valid = events.filter((ev) => ev.name && ev.date);
    if (!valid.length) return setError("Hacen falta al menos un nombre y una fecha.");
    setCreating(true);
    if (!user?.id) return setError("Debes tener la sesión iniciada para crear eventos.");
    let ok = 0;
    try {
      for (const ev of valid) {
        const fullName = title.trim() ? `${title.trim()} / ${ev.name}` : ev.name;
        // Si no se ha elegido actividad, se usa la primera disponible (la BD exige activity_id).
        const activityId = Number(ev.activityId) || activities[0]?.id;
        if (!activityId) {
          setError(`${fullName}: no hay ninguna actividad/categoría disponible.`);
          continue;
        }
        try {
          const dateActivity = new Date(`${ev.date}T${ev.time || "12:00"}:00`).toISOString();
          const description = [ev.place ? `Lugar: ${ev.place}.` : "", ev.description || ""].join(" ").trim();
          await createEvent({
            activityId,
            name: fullName,
            description,
            dateActivity,
            userId: user.id,
            price: ev.price,
            signupEnabled: ev.signup_enabled,
          });
          ok++;
        } catch (err) {
          setError(`${fullName}: ${err.message}`);
        }
      }
      setMsg(`Eventos creados: ${ok}/${valid.length}.`);
      if (ok === valid.length) setEvents(null);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <p className="mb-4 text-gray-600 dark:text-gray-400">
        Sube la foto de un cartel de fiestas y la IA extrae los actos (fecha, hora y lugar). Revísalos
        y créalos en el calendario de un clic.
      </p>
      <Flash msg={msg} error={error} />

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
          <div className="card mt-8 p-4">
            <label className="label" htmlFor="poster-title">Título del cartel</label>
            <input id="poster-title" className="input" placeholder="p. ej. Halloween 2026" value={title} onChange={(e) => setTitle(e.target.value)} />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Se antepone al nombre de cada acto: <b>Título / Acto</b>.
            </p>
          </div>

          <h2 className="mt-6 mb-3 text-xl">Actos detectados</h2>
          <div className="space-y-3">
            {events.map((ev, i) => (
              <div key={i} className="card p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="label">Nombre</label>
                    <input className="input" value={ev.name} onChange={(e) => setEv(i, { name: e.target.value })} />
                    {title.trim() && (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Se creará como: <b>{title.trim()} / {ev.name}</b></p>
                    )}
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
                    <input type="number" min="0" step="0.01" className="input" placeholder="vacío = Sin definir" value={ev.price ?? ""} onChange={(e) => setEv(i, { price: e.target.value })} />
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

          <div className="card mt-6 p-6">
            <h2 className="mb-2 text-lg">Publicar en redes</h2>
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
              Publica el cartel en Facebook e Instagram con el texto del aviso.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline" disabled={socialBusy !== ""} onClick={() => publishSocial("facebook")}>
                <i className="ri-facebook-fill" /> {socialBusy === "facebook" ? "Publicando…" : "Facebook"}
              </button>
              <button type="button" className="btn btn-outline" disabled={socialBusy !== ""} onClick={() => publishSocial("instagram")}>
                <i className="ri-instagram-line" /> {socialBusy === "instagram" ? "Publicando…" : "Instagram"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
