import { useEffect, useState } from "react";
import { getAllHomeTips, addHomeTip, updateHomeTip, deleteHomeTip } from "@/lib/siteApi";
import { getPoster, uploadPoster, deletePoster } from "@/lib/media";
import useFlash from "@/lib/useFlash";
import Flash from "@/components/admin/Flash";
import CartelesPanel from "@/components/admin/CartelesPanel";
import BackButton from "@/components/layout/BackButton";

const ICONS = ["ri-lightbulb-line", "ri-calendar-event-line", "ri-image-add-line", "ri-gift-line", "ri-robot-line", "ri-earth-line", "ri-calendar-2-line", "ri-megaphone-line"];

export default function AdminPortada() {
  const [tips, setTips] = useState([]);
  const [poster, setPoster] = useState(null);
  const [form, setForm] = useState({ text: "", icon: "ri-lightbulb-line" });
  const [editId, setEditId] = useState(null);
  const [posterForm, setPosterForm] = useState({ title: "", until_date: "" });
  const [posterFile, setPosterFile] = useState(null);
  const { msg, error, setMsg, setError, reset } = useFlash();
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("notas");

  const load = () => {
    getAllHomeTips().then(setTips).catch((e) => setError(e.message));
    getPoster().then(setPoster).catch(() => {});
  };
  useEffect(() => {
    load();
  }, []);

  const onSubmitTip = async (e) => {
    e.preventDefault();
    reset();
    if (!form.text.trim()) return setError("Escribe el texto.");
    try {
      if (editId) {
        await updateHomeTip(editId, form);
        setMsg("Nota actualizada.");
      } else {
        await addHomeTip({ ...form, position: tips.length });
        setMsg("Nota añadida.");
      }
      setForm({ text: "", icon: "ri-lightbulb-line" });
      setEditId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const onDeleteTip = async (t) => {
    if (!window.confirm("¿Borrar esta nota?")) return;
    try {
      await deleteHomeTip(t.id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const onToggleTip = async (t) => {
    try {
      await updateHomeTip(t.id, { active: !t.active });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const onPublishPoster = async (e) => {
    e.preventDefault();
    reset();
    if (!posterFile) return setError("Elige la imagen del cartel.");
    setBusy(true);
    try {
      await uploadPoster(posterFile, posterForm.title, posterForm.until_date);
      setPosterFile(null);
      setPosterForm({ title: "", until_date: "" });
      setMsg("Cartel publicado en la portada.");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onClearPoster = async () => {
    if (!window.confirm("¿Quitar el cartel de la portada?")) return;
    try {
      await deletePoster(poster?.id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Portada</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Las notas/sugerencias de la portada y el cartel de fiestas (con análisis de carteles).
      </p>
      <Flash msg={msg} error={error} />

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: "notas", label: "Notas", icon: "ri-lightbulb-line" },
          { id: "carteles", label: "Carteles", icon: "ri-scan-2-line" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`btn ${tab === t.id ? "btn-primary" : "btn-outline"}`}
          >
            <i className={t.icon} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "carteles" ? (
        <>
          {/* Cartel de la portada */}
          <h2 className="mb-3 text-xl">Cartel de la portada</h2>
          {poster && (
            <div className="card mb-3 flex items-center gap-4 p-4">
              <img src={poster.image} alt="" className="h-24 w-24 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-800 dark:text-gray-100">{poster.title || "Cartel"}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {poster.until_date ? `Visible hasta ${poster.until_date}` : "Sin fecha de fin"}
                </p>
              </div>
              <button type="button" className="btn btn-danger" onClick={onClearPoster}>Quitar</button>
            </div>
          )}
          <form onSubmit={onPublishPoster} className="card grid gap-3 p-4 sm:grid-cols-2">
            <input type="file" accept="image/*" className="input sm:col-span-2" onChange={(e) => setPosterFile(e.target.files?.[0] || null)} />
            <input className="input" placeholder="Título (opcional)" value={posterForm.title} onChange={(e) => setPosterForm({ ...posterForm, title: e.target.value })} />
            <div>
              <label className="label" htmlFor="until">Visible hasta (fecha de la fiesta)</label>
              <input id="until" type="date" className="input" value={posterForm.until_date} onChange={(e) => setPosterForm({ ...posterForm, until_date: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary sm:col-span-2" disabled={busy}>
              {busy ? "Publicando…" : "Publicar cartel"}
            </button>
          </form>

          <div className="mt-8">
            <CartelesPanel />
          </div>
        </>
      ) : (
        <>
          {/* Notas */}
          <h2 className="mb-3 text-xl">Notas / sugerencias (cuando no hay cartel)</h2>
          <form onSubmit={onSubmitTip} className="card mb-4 space-y-3 p-4">
            <input className="input" placeholder="p. ej. Crea un evento y avisa a los vecinos" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
            <div className="flex flex-wrap gap-2">
              {ICONS.map((ic) => (
                <button type="button" key={ic} onClick={() => setForm({ ...form, icon: ic })}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border text-lg ${form.icon === ic ? "border-primary bg-primary/10 text-primary-dark" : "border-gray-200 text-gray-600 dark:text-gray-400"}`}>
                  <i className={ic} />
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary">{editId ? "Guardar" : "Añadir"}</button>
              {editId && <button type="button" className="btn btn-outline" onClick={() => { setEditId(null); setForm({ text: "", icon: "ri-lightbulb-line" }); }}>Cancelar</button>}
            </div>
          </form>

          <div className="card divide-y divide-gray-100 dark:divide-gray-800">
            {tips.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-2">
                  <i className={`${t.icon || "ri-lightbulb-line"} text-primary`} />
                  <span className={`truncate text-sm ${t.active ? "text-gray-800 dark:text-gray-100" : "text-gray-400 line-through"}`}>{t.text}</span>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" className="btn btn-outline" onClick={() => onToggleTip(t)}>{t.active ? "Ocultar" : "Mostrar"}</button>
                  <button type="button" className="btn btn-outline" onClick={() => { setEditId(t.id); setForm({ text: t.text, icon: t.icon || "ri-lightbulb-line" }); }}>Editar</button>
                  <button type="button" className="btn btn-danger" onClick={() => onDeleteTip(t)}>Borrar</button>
                </div>
              </div>
            ))}
            {tips.length === 0 && <p className="p-4 text-sm text-gray-400">No hay notas.</p>}
          </div>
        </>
      )}
    </div>
  );
}
