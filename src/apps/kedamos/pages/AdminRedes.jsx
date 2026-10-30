import { useEffect, useState } from "react";
import {
  getSocialPosts,
  createSocialPost,
  updateSocialPost,
  publishSocialPost,
  deleteSocialPost,
  generateSocialCaption,
  getWhatsappGroups,
  getWhatsappStatus,
} from "@/lib/media";
import { getGalleryCategories, getGallery, getCommunityLinks } from "@/lib/siteApi";
import ShareButtons from "@/components/site/ShareButtons";
import useFlash from "@/lib/useFlash";
import Flash from "@/components/admin/Flash";
import BackButton from "@/components/layout/BackButton";

const NETWORKS = [
  { id: "facebook", label: "Facebook", icon: "ri-facebook-fill" },
  { id: "instagram", label: "Instagram", icon: "ri-instagram-line" },
  { id: "whatsapp", label: "WhatsApp", icon: "ri-whatsapp-line" },
];

const AUTO_PUBLISH = ["facebook", "instagram"];

const STATUS = {
  draft: { label: "Borrador", cls: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" },
  scheduled: { label: "Programada", cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  published: { label: "Publicada", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  failed: { label: "Error", cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" },
};

const netOf = (id) => NETWORKS.find((n) => n.id === id) || { label: id, icon: "ri-share-line" };

const empty = { networks: [], theme: "", body: "", image_urls: [], scheduled_at: "", target: "" };

export default function AdminRedes() {
  const [posts, setPosts] = useState([]);
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const { msg, error, setMsg, setError, reset } = useFlash();
  const [cats, setCats] = useState([]);
  const [pickerCat, setPickerCat] = useState("");
  const [pickerImgs, setPickerImgs] = useState([]);
  const [showPicker, setShowPicker] = useState(false);
  const [groups, setGroups] = useState([]);
  const [addUrl, setAddUrl] = useState("");

  const load = () => getSocialPosts(filter).then(setPosts).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  // Grupos de WhatsApp disponibles (para elegir el destino).
  useEffect(() => {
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

  useEffect(() => {
    getGalleryCategories()
      .then((cs) => {
        setCats(cs || []);
        if (cs?.[0]) setPickerCat(cs[0].key);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!pickerCat) return;
    getGallery(pickerCat)
      .then((imgs) => setPickerImgs(imgs || []))
      .catch(() => setPickerImgs([]));
  }, [pickerCat]);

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
    reset();
    if (!form.body.trim()) return setError("Escribe el texto de la publicación.");
    if (!form.networks.length) return setError("Elige al menos una red.");
    setBusy(true);
    try {
      const scheduled_at = form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null;
      if (editingId) {
        await updateSocialPost({
          id: editingId,
          network: form.networks[0],
          body: form.body,
          image_url: form.image_urls[0] || null,
          image_urls: form.image_urls.length ? form.image_urls : null,
          target: form.networks[0] === "whatsapp" ? form.target || null : null,
          scheduled_at,
        });
      } else {
        for (const network of form.networks) {
          await createSocialPost({
            network,
            body: form.body,
            image_url: form.image_urls[0] || null,
            image_urls: form.image_urls.length ? form.image_urls : null,
            target: network === "whatsapp" ? form.target || null : null,
            scheduled_at,
          });
        }
      }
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

  // Crear y publicar al momento (sin esperar a la fecha).
  const onPublishNow = async () => {
    reset();
    if (!form.body.trim()) return setError("Escribe el texto de la publicación.");
    if (!form.networks.length) return setError("Elige al menos una red.");
    setBusy(true);
    try {
      let done = 0;
      for (const network of form.networks) {
        const created = await createSocialPost({
          network,
          body: form.body,
          image_url: form.image_urls[0] || null,
          image_urls: form.image_urls.length ? form.image_urls : null,
          target: network === "whatsapp" ? form.target || null : null,
          scheduled_at: null,
        });
        const id = created?.post?.id;
        if (id) {
          await publishSocialPost(id);
          done++;
        }
      }
      setMsg(`Publicado ahora: ${done}/${form.networks.length}.`);
      setForm(empty);
      setEditingId(null);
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
      networks: [p.network],
      theme: "",
      body: p.body || "",
      image_urls: Array.isArray(p.image_urls) && p.image_urls.length
        ? p.image_urls
        : (p.image_url ? [p.image_url] : []),
      scheduled_at: p.scheduled_at ? new Date(p.scheduled_at).toISOString().slice(0, 16) : "",
      target: p.target || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onPublish = async (p) => {
    const canAuto = AUTO_PUBLISH.includes(p.network);
    if (!window.confirm(canAuto ? `¿Publicar ahora en ${netOf(p.network).label}?` : "¿Marcar como publicada?")) return;
    reset();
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
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Publicaciones en Redes</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Planifica las publicaciones en redes (borrador o con fecha), redáctalas con IA, elige la
        imagen de la galería y publícalas en Facebook e Instagram. Las que tienen fecha se publican
        solas a su hora.
      </p>

      {/* Formulario */}
      <form onSubmit={onSubmit} className="card space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label className="label">Redes</label>
            <div className="flex flex-wrap gap-4">
              {NETWORKS.map((n) => (
                <label key={n.id} className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                  <input
                    type="checkbox"
                    checked={form.networks.includes(n.id)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        networks: e.target.checked ? [...f.networks, n.id] : f.networks.filter((x) => x !== n.id),
                      }))
                    }
                  />
                  <i className={`${n.icon} text-lg text-primary`} /> {n.label}
                </label>
              ))}
            </div>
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
        {form.networks.includes("whatsapp") && (
          <div>
            <label className="label" htmlFor="wa-group">Grupo de WhatsApp</label>
            <select id="wa-group" className="input" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })}>
              <option value="">— Grupo por defecto —</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name} — {g.id}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="label" htmlFor="texto">Texto</label>
          <textarea id="texto" rows={4} className="input" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
        </div>
        <div>
          <label className="label">Imágenes (puedes añadir varias)</label>
          <div className="flex gap-2">
            <input
              id="img"
              className="input"
              placeholder="https://villadeciria.com/media-img/..."
              value={addUrl}
              onChange={(e) => setAddUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const u = addUrl.trim();
                  if (u) {
                    setForm((f) => ({ ...f, image_urls: f.image_urls.includes(u) ? f.image_urls : [...f.image_urls, u] }));
                    setAddUrl("");
                  }
                }
              }}
            />
            <button
              type="button"
              className="btn btn-outline shrink-0"
              onClick={() => {
                const u = addUrl.trim();
                if (u) {
                  setForm((f) => ({ ...f, image_urls: f.image_urls.includes(u) ? f.image_urls : [...f.image_urls, u] }));
                  setAddUrl("");
                }
              }}
            >
              <i className="ri-add-line" /> Añadir
            </button>
            <button type="button" className="btn btn-outline shrink-0" onClick={() => setShowPicker((v) => !v)}>
              <i className="ri-image-line" /> Galería
            </button>
          </div>

          {form.image_urls.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {form.image_urls.map((u, idx) => (
                <div key={u + idx} className="relative">
                  <img src={u} alt="" className="h-20 w-20 rounded-lg object-cover ring-1 ring-gray-200 dark:ring-gray-700" />
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, image_urls: f.image_urls.filter((_, i) => i !== idx) }))}
                    className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs text-white shadow"
                    title="Quitar"
                  >
                    <i className="ri-close-line" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {showPicker && (
            <div className="mt-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
              <select className="input" value={pickerCat} onChange={(e) => setPickerCat(e.target.value)}>
                {cats.map((c) => (
                  <option key={c.key} value={c.key}>{c.title}</option>
                ))}
              </select>
              <p className="mt-2 text-xs text-gray-500">Pulsa las imágenes para añadirlas (varias).</p>
              <div className="mt-3 grid max-h-64 grid-cols-3 gap-2 overflow-auto sm:grid-cols-4">
                {pickerImgs.map((im) => {
                  const selected = form.image_urls.includes(im.image);
                  return (
                    <button
                      type="button"
                      key={im.id}
                      onClick={() => {
                        setForm((f) => ({
                          ...f,
                          image_urls: selected
                            ? f.image_urls.filter((u) => u !== im.image)
                            : [...f.image_urls, im.image],
                        }));
                      }}
                    >
                      <img
                        src={im.image}
                        alt=""
                        loading="lazy"
                        className={`h-20 w-full rounded object-cover hover:ring-2 hover:ring-primary ${
                          selected ? "ring-2 ring-primary" : ""
                        }`}
                      />
                    </button>
                  );
                })}
                {pickerImgs.length === 0 && (
                  <p className="col-span-full text-sm text-gray-400">Sin imágenes en esta categoría.</p>
                )}
              </div>
            </div>
          )}
        </div>
        <Flash msg={msg} error={error} className="" />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {editingId ? "Guardar cambios" : "Añadir al calendario"}
          </button>
          {!editingId && (
            <button type="button" className="btn btn-success" disabled={busy} onClick={onPublishNow}>
              <i className="ri-send-plane-fill" /> Publicar ahora
            </button>
          )}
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

      {/* Filtros: despliegan la lista; pulsar el activo la vuelve a plegar */}
      <div className="mt-6 mb-3 flex flex-wrap gap-2">
        {[["", "Todas"], ["draft", "Borradores"], ["scheduled", "Programadas"], ["published", "Publicadas"]].map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id && open}
            aria-expanded={open}
            onClick={() => {
              if (filter === id && open) {
                setOpen(false);
                return;
              }
              setFilter(id);
              setOpen(true);
            }}
            className={`btn ${filter === id && open ? "btn-primary" : "btn-outline"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {!open && (
        <p className="text-sm text-gray-500 dark:text-gray-400">Pulsa una categoría para ver las publicaciones.</p>
      )}

      {open && (posts.length === 0 ? (
        <p className="card p-6 text-sm text-gray-500 dark:text-gray-400">No hay publicaciones.</p>
      ) : (
        <div className="space-y-2">
          {posts.map((p) => {
            const net = netOf(p.network);
            const st = STATUS[p.status] || STATUS.draft;
            const published = p.status === "published";
            const canAuto = AUTO_PUBLISH.includes(p.network);
            return (
              <div key={p.id} className="card flex items-center gap-3 p-3">
                {(() => {
                  const imgs = Array.isArray(p.image_urls) && p.image_urls.length ? p.image_urls : (p.image_url ? [p.image_url] : []);
                  return imgs.length ? (
                    <div className="relative shrink-0">
                      <img src={imgs[0]} alt="" loading="lazy" className="h-14 w-14 rounded-lg object-cover" />
                      {imgs.length > 1 && (
                        <span className="absolute -bottom-1 -right-1 rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">
                          +{imgs.length - 1}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-400 dark:bg-gray-800">
                      <i className="ri-image-line text-xl" />
                    </span>
                  );
                })()}
                <div className="min-w-0 flex-1">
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
                    {p.network === "whatsapp" && (
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        <i className="ri-group-line" /> {groups.find((g) => g.id === p.target)?.name || "Grupo por defecto"}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-gray-700 dark:text-gray-300" title={p.body}>{p.body}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                  {!published && (
                    <button type="button" className="btn btn-outline" title="Editar" onClick={() => onEdit(p)}>
                      <i className="ri-edit-line" />
                    </button>
                  )}
                  {!published && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      title={canAuto ? `Publicar en ${net.label}` : "Marcar publicada"}
                      onClick={() => onPublish(p)}
                    >
                      <i className={canAuto ? "ri-send-plane-line" : "ri-check-line"} />
                    </button>
                  )}
                  <button type="button" className="btn btn-outline" title="Borrar" onClick={() => onDelete(p)}>
                    <i className="ri-delete-bin-line" />
                  </button>
                  {!published && <ShareButtons url={p.image_url || "https://villadeciria.com/"} text={p.body} compact />}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
