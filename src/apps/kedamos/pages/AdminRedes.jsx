import { useEffect, useState } from "react";
import {
  getSocialPosts,
  createSocialPost,
  updateSocialPost,
  publishSocialPost,
  deleteSocialPost,
  generateSocialCaption,
} from "@/lib/media";
import ShareButtons from "@/components/site/ShareButtons";

const NETWORKS = [
  { id: "facebook", label: "Facebook", icon: "ri-facebook-fill" },
  { id: "instagram", label: "Instagram", icon: "ri-instagram-line" },
  { id: "threads", label: "Threads", icon: "ri-threads-line" },
  { id: "x", label: "X", icon: "ri-twitter-x-fill" },
  { id: "whatsapp", label: "WhatsApp", icon: "ri-whatsapp-line" },
];

const AUTO_PUBLISH = ["facebook", "instagram", "threads"];

const STATUS = {
  draft: { label: "Borrador", cls: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" },
  scheduled: { label: "Programada", cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  published: { label: "Publicada", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  failed: { label: "Error", cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" },
};

const netOf = (id) => NETWORKS.find((n) => n.id === id) || { label: id, icon: "ri-share-line" };

const empty = { network: "facebook", theme: "", body: "", image_url: "", scheduled_at: "" };

export default function AdminRedes() {
  const [posts, setPosts] = useState([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = () => getSocialPosts(filter).then(setPosts).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const onGenerate = async () => {
    setError("");
    try {
      const r = await generateSocialCaption(form.theme || form.body, form.body);
      setForm((f) => ({ ...f, body: r.caption || f.body }));
    } catch (e) {
      setError(e.message);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    if (!form.body.trim()) return setError("Escribe el texto de la publicación.");
    setBusy(true);
    try {
      const scheduled_at = form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null;
      const data = {
        network: form.network,
        body: form.body,
        image_url: form.image_url || null,
        scheduled_at,
      };
      if (editingId) await updateSocialPost({ id: editingId, ...data });
      else await createSocialPost(data);
      setForm(empty);
      setEditingId(null);
      setMsg("Guardado.");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onEdit = (p) => {
    setEditingId(p.id);
    setForm({
      network: p.network,
      theme: "",
      body: p.body || "",
      image_url: p.image_url || "",
      scheduled_at: p.scheduled_at ? new Date(p.scheduled_at).toISOString().slice(0, 16) : "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onPublish = async (p) => {
    const canAuto = AUTO_PUBLISH.includes(p.network);
    if (!window.confirm(canAuto ? `¿Publicar ahora en ${netOf(p.network).label}?` : "¿Marcar como publicada?")) return;
    setError("");
    setMsg("");
    try {
      const r = await publishSocialPost(p.id);
      setMsg(r.auto ? `Publicada en ${netOf(p.network).label} ✅` : "Marcada como publicada.");
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const onDelete = async (p) => {
    if (!window.confirm("¿Borrar esta publicación?")) return;
    try {
      await deleteSocialPost(p.id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-2 text-3xl">Calendario de redes</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Planifica las publicaciones en redes (borrador o con fecha), redáctalas con IA y márcalas
        como publicadas. La publicación automática se conectará cuando estén los permisos de Meta/X.
      </p>

      {/* Formulario */}
      <form onSubmit={onSubmit} className="card space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="red">Red</label>
            <select id="red" className="input" value={form.network} onChange={(e) => setForm({ ...form, network: e.target.value })}>
              {NETWORKS.map((n) => (
                <option key={n.id} value={n.id}>{n.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="tema">Tema (para la IA)</label>
            <input id="tema" className="input" placeholder="p. ej. atardecer en el castillo" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="fecha">Fecha (opcional)</label>
            <input id="fecha" type="datetime-local" className="input" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="texto">Texto</label>
          <textarea id="texto" rows={4} className="input" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="img">Imagen (URL, opcional)</label>
          <input id="img" className="input" placeholder="https://villadeciria.com/media-img/..." value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
        </div>
        {msg && <p className="text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {editingId ? "Guardar cambios" : "Añadir al calendario"}
          </button>
          <button type="button" className="btn btn-outline" onClick={onGenerate}>
            <i className="ri-magic-line" /> Redactar con IA
          </button>
          {editingId && (
            <button type="button" className="btn btn-outline" onClick={() => { setEditingId(null); setForm(empty); }}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      {/* Filtros */}
      <div className="mt-6 mb-3 flex flex-wrap gap-2">
        {[["", "Todas"], ["draft", "Borradores"], ["scheduled", "Programadas"], ["published", "Publicadas"]].map(([id, label]) => (
          <button key={id} type="button" onClick={() => setFilter(id)} className={`btn ${filter === id ? "btn-primary" : "btn-outline"}`}>
            {label}
          </button>
        ))}
      </div>

      {posts.length === 0 && (
        <p className="card p-6 text-sm text-gray-500 dark:text-gray-400">No hay publicaciones.</p>
      )}

      <div className="space-y-3">
        {posts.map((p) => {
          const net = netOf(p.network);
          const st = STATUS[p.status] || STATUS.draft;
          return (
            <div key={p.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-sm font-medium text-gray-700 dark:text-gray-200">
                  <i className={`${net.icon} text-lg text-primary`} /> {net.label}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${st.cls}`}>{st.label}</span>
                {p.scheduled_at && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {new Date(p.scheduled_at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}
                  </span>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-300">{p.body}</p>
              {p.image_url && (
                <img src={p.image_url} alt="" loading="lazy" className="mt-2 h-28 rounded-lg object-cover" />
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" className="btn btn-outline" onClick={() => onEdit(p)}>
                  <i className="ri-edit-line" /> Editar
                </button>
                {p.status !== "published" && (
                  <button type="button" className="btn btn-outline" onClick={() => onPublish(p)}>
                    <i className={AUTO_PUBLISH.includes(p.network) ? "ri-send-plane-line" : "ri-check-line"} />{" "}
                    {AUTO_PUBLISH.includes(p.network) ? `Publicar en ${netOf(p.network).label}` : "Marcar publicada"}
                  </button>
                )}
                <button type="button" className="btn btn-outline" onClick={() => onDelete(p)}>
                  <i className="ri-delete-bin-line" /> Borrar
                </button>
                <ShareButtons url={p.image_url || "https://villadeciria.com/"} text={p.body} compact />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
