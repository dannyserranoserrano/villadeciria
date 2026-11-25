import { useEffect, useMemo, useState } from "react";
import {
  addGalleryCategory,
  addGalleryImage,
  addSubcategory,
  addVideo,
  deleteGalleryCategory,
  deleteGalleryImage,
  deleteSubcategory,
  deleteVideo,
  getGallery,
  getGalleryCategories,
  getSubcategories,
  getVideos,
  updateGalleryCategory,
  updateGalleryImage,
  updateSubcategory,
} from "@/lib/siteApi";
import { deleteR2Object, uploadImageDirect } from "@/lib/media";
import { useAuth } from "@/lib/authContext";
import useFlash from "@/lib/useFlash";
import BackButton from "@/components/layout/BackButton";
import UploadImagePanel from "@/components/admin/UploadImagePanel";

function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function imageLabel(g) {
  return `${g.category || "otros"}${g.group_title ? ` › ${g.group_title}` : ""} — ${(g.image || "").split("/").pop()}`;
}

// Selector de portada con miniaturas: muestra la imagen elegida y un desplegable
// con todas las imágenes de la galería para elegir viéndolas.
function CoverPicker({ value, onChange, images }) {
  const [open, setOpen] = useState(false);
  const selected = (images || []).find((g) => g.image === value);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="input flex cursor-pointer items-center gap-2 text-left"
      >
        {selected ? (
          <img src={selected.image} alt="" className="h-7 w-12 shrink-0 rounded object-cover" />
        ) : (
          <i className="ri-image-line shrink-0 text-lg text-gray-400" />
        )}
        <span className="flex-1 truncate">{selected ? imageLabel(selected) : "Sin portada"}</span>
        <i className={`ri-arrow-down-s-line shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="mb-2 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              <i className="ri-image-line" /> Sin portada
            </button>
            <div className="grid grid-cols-4 gap-2">
              {(images || []).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  title={imageLabel(g)}
                  onClick={() => {
                    onChange(g.image);
                    setOpen(false);
                  }}
                  className={`overflow-hidden rounded-lg border-2 ${
                    g.image === value ? "border-primary" : "border-transparent hover:border-gray-300"
                  }`}
                >
                  <img src={g.image} alt="" loading="lazy" className="h-14 w-full rounded object-cover" />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function parseYouTubeId(url) {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  if (/^[\w-]{11}$/.test(url.trim())) return url.trim();
  return null;
}

function Section({ title, count, children, defaultOpen = false }) {
  return (
    <details className="card mb-6 p-4" open={defaultOpen}>
      <summary className="flex cursor-pointer items-center justify-between text-xl font-bold">
        <span>{title}</span>
        {count != null && <span className="text-sm font-normal text-gray-400">{count}</span>}
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}

export default function AdminGallery() {
  const { isOwner } = useAuth();
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [videos, setVideos] = useState([]);
  const { msg: message, error, setError, ok, fail } = useFlash();
  const [busy, setBusy] = useState(false);

  const [catForm, setCatForm] = useState({ title: "", description: "", cover_image: "", is_public: false, visible: true });
  const [catFiles, setCatFiles] = useState([]);
  const [editCat, setEditCat] = useState(null); // { key, title, description, cover_image, is_public }

  const [subForm, setSubForm] = useState({ category: "", title: "" });
  const [subCat, setSubCat] = useState("");
  const [editSub, setEditSub] = useState(null); // { id, title, cover_image }
  const [editSubFile, setEditSubFile] = useState(null);

  const [editImg, setEditImg] = useState(null); // { id, category, group_title }

  const [videoForm, setVideoForm] = useState({ url: "", title: "" });

  const load = async () => {
    try {
      const [c, s, g, v] = await Promise.all([
        getGalleryCategories(),
        getSubcategories(),
        getGallery(),
        getVideos(),
      ]);
      setCategories(c);
      setSubcategories(s);
      setGallery(g);
      setVideos(v);
      setSubForm((f) => ({ ...f, category: f.category || c[0]?.key || "" }));
      setSubCat((v) => v || c[0]?.key || "");
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const subsOf = (cat) => subcategories.filter((s) => s.category === cat);

  const grouped = useMemo(() => {
    const out = {};
    for (const im of gallery) {
      const cat = im.category || "otros";
      const sub = im.group_title || "";
      out[cat] = out[cat] || {};
      out[cat][sub] = out[cat][sub] || [];
      out[cat][sub].push(im);
    }
    return out;
  }, [gallery]);

  // Imágenes de la categoría "eventos-realizados" (agrupadas por evento).
  const eventosRealizados = useMemo(() => {
    const map = {};
    for (const im of gallery) {
      if (im.category !== "eventos-realizados") continue;
      const sub = im.group_title || "Sin evento";
      (map[sub] = map[sub] || []).push(im);
    }
    return Object.entries(map)
      .map(([name, items]) => ({ name, items }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [gallery]);

  const flash = (m) => ok(m, 4000);

  // ---- Categorías ----
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!catForm.title) return setError("El título es obligatorio.");
    setBusy(true);
    try {
      const key = slugify(catForm.title);
      let uploaded = 0;
      for (const f of catFiles) {
        const { url } = await uploadImageDirect(f, "categorias");
        await addGalleryImage({ category: key, image: url });
        uploaded++;
      }
      await addGalleryCategory({
        key,
        title: catForm.title,
        description: catForm.description,
        cover_image: catForm.cover_image,
        is_public: catForm.is_public,
        visible: catForm.visible,
        position: categories.length,
      });
      setCatForm({ title: "", description: "", cover_image: "", is_public: false, visible: true });
      setCatFiles([]);
      flash(`Categoría creada${uploaded ? ` con ${uploaded} imagen(es)` : ""}.`);
      await load();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async () => {
    try {
      await updateGalleryCategory(editCat.key, {
        title: editCat.title,
        description: editCat.description,
        cover_image: editCat.cover_image,
        is_public: editCat.is_public,
        visible: editCat.visible,
      });
      setEditCat(null);
      flash("Categoría actualizada.");
      await load();
    } catch (err) {
      fail(err);
    }
  };

  const handleDeleteCategory = async (key) => {
    if (!window.confirm(`¿Borrar la categoría "${key}"? (las imágenes seguirán existiendo)`)) return;
    try {
      await deleteGalleryCategory(key);
      await load();
    } catch (err) {
      fail(err);
    }
  };

  // ---- Subcategorías ----
  const handleAddSub = async (e) => {
    e.preventDefault();
    if (!subCat || !subForm.title) return setError("Categoría y título requeridos.");
    try {
      await addSubcategory({ category: subCat, title: subForm.title });
      setSubForm((f) => ({ ...f, title: "" }));
      flash("Subcategoría añadida.");
      await load();
    } catch (err) {
      fail(err);
    }
  };
  const handleDeleteSub = async (id) => {
    if (!window.confirm("¿Borrar esta subcategoría?")) return;
    try {
      await deleteSubcategory(id);
      await load();
    } catch (err) {
      fail(err);
    }
  };

  const handleUpdateSub = async () => {
    try {
      let cover = editSub.cover_image;
      if (editSubFile) cover = (await uploadImageDirect(editSubFile, "subcategorias")).url;
      await updateSubcategory(editSub.id, { title: editSub.title, cover_image: cover || null });
      setEditSub(null);
      setEditSubFile(null);
      flash("Subcategoría actualizada.");
      await load();
    } catch (err) {
      fail(err);
    }
  };

  // ---- Imágenes ----
  const handleSaveImage = async () => {
    try {
      await updateGalleryImage(editImg.id, { category: editImg.category, group_title: editImg.group_title });
      setEditImg(null);
      flash("Imagen actualizada.");
      await load();
    } catch (err) {
      fail(err);
    }
  };

  const handleDeleteImage = async (im) => {
    if (!window.confirm("¿Quitar esta imagen de la galería?")) return;
    try {
      // Borra también el objeto de R2 (sin bloquear si falla).
      await deleteR2Object(im.image).catch(() => {});
      await deleteGalleryImage(im.id);
      await load();
    } catch (err) {
      fail(err);
    }
  };

  // ---- Vídeos ----
  const handleAddVideo = async (e) => {
    e.preventDefault();
    const id = parseYouTubeId(videoForm.url);
    if (!id) return setError("URL de YouTube no válida.");
    setBusy(true);
    try {
      await addVideo({ youtube_id: id, title: videoForm.title || "Vídeo" });
      setVideoForm({ url: "", title: "" });
      flash("Vídeo añadido.");
      await load();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };
  const handleDeleteVideo = async (id) => {
    if (!window.confirm("¿Eliminar este vídeo?")) return;
    try {
      await deleteVideo(id);
      await load();
    } catch (err) {
      fail(err);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-6 text-3xl">Galería (administración)</h1>
      {message && <p className="mb-4 rounded bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{message}</p>}
      {error && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p>}

      {/* CATEGORÍAS */}
      <Section title="Categorías" count={categories.length} defaultOpen>
        <form onSubmit={handleAddCategory} className="mb-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" placeholder="Título (p. ej. Fotos antiguas)" value={catForm.title} onChange={(e) => setCatForm({ ...catForm, title: e.target.value })} />
            <input className="input" placeholder="Descripción" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
            <CoverPicker value={catForm.cover_image} onChange={(url) => setCatForm({ ...catForm, cover_image: url })} images={gallery} />
            <input type="file" accept="image/*" multiple className="input" onChange={(e) => setCatFiles(Array.from(e.target.files || []))} />
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" className="h-4 w-4" checked={catForm.visible} onChange={(e) => setCatForm({ ...catForm, visible: e.target.checked })} />
            Visible en la galería
          </label>
          {isOwner && (
            <label className="mt-3 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" className="h-4 w-4" checked={catForm.is_public} onChange={(e) => setCatForm({ ...catForm, is_public: e.target.checked })} />
              Visible sin iniciar sesión (pública)
            </label>
          )}
          <div className="mt-3">
            <button type="submit" className="btn btn-success" disabled={busy}>Crear categoría</button>
          </div>
        </form>
        <div className="divide-y divide-gray-100">
          {categories.map((c) => (
            <div key={c.key} className="py-2">
              {editCat?.key === c.key ? (
                <div className="grid gap-2 sm:grid-cols-3">
                  <input className="input" value={editCat.title} onChange={(e) => setEditCat({ ...editCat, title: e.target.value })} />
                  <input className="input" value={editCat.description || ""} onChange={(e) => setEditCat({ ...editCat, description: e.target.value })} />
                  <CoverPicker value={editCat.cover_image || ""} onChange={(url) => setEditCat({ ...editCat, cover_image: url })} images={gallery} />
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 sm:col-span-3">
                    <input type="checkbox" className="h-4 w-4" checked={editCat.visible !== false} onChange={(e) => setEditCat({ ...editCat, visible: e.target.checked })} />
                    Visible en la galería
                  </label>
                  {isOwner && (
                    <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 sm:col-span-3">
                      <input type="checkbox" className="h-4 w-4" checked={!!editCat.is_public} onChange={(e) => setEditCat({ ...editCat, is_public: e.target.checked })} />
                      Visible sin iniciar sesión (pública)
                    </label>
                  )}
                  <div className="flex gap-2 sm:col-span-3">
                    <button className="btn btn-primary" onClick={handleSaveCategory}>Guardar</button>
                    <button className="btn btn-outline" onClick={() => setEditCat(null)}>Cancelar</button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    {c.cover_image && <img src={c.cover_image} alt="" className="h-10 w-16 shrink-0 rounded object-cover" />}
                    <div className="min-w-0">
                      <p className="break-words font-medium text-gray-800 dark:text-gray-100">
                        {c.title}
                        {!c.visible && (
                          <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">Oculta</span>
                        )}
                        {c.is_public ? (
                          <span className="ml-2 rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Pública</span>
                        ) : (
                          <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500 dark:bg-gray-700 dark:text-gray-300">Requiere login</span>
                        )}
                      </p>
                      <p className="text-xs text-gray-400">{c.key}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2 self-end sm:self-auto">
                    <button
                      className="btn btn-outline btn-compact"
                      title="Editar categoría"
                      aria-label="Editar categoría"
                      onClick={() => setEditCat({ key: c.key, title: c.title, description: c.description, cover_image: c.cover_image, is_public: !!c.is_public, visible: c.visible !== false })}
                    >
                      <i className="ri-edit-line" aria-hidden="true" />
                      <span className="hidden md:inline">Editar</span>
                    </button>
                    <button
                      className="btn btn-danger btn-compact"
                      title="Borrar categoría"
                      aria-label="Borrar categoría"
                      onClick={() => handleDeleteCategory(c.key)}
                    >
                      <i className="ri-delete-bin-line" aria-hidden="true" />
                      <span className="hidden md:inline">Borrar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </Section>

      {/* SUBCATEGORÍAS */}
      <Section title="Subcategorías" count={subcategories.length}>
        <div className="mb-3">
          <label className="label">Categoría</label>
          <select className="input w-auto" value={subCat} onChange={(e) => setSubCat(e.target.value)}>
            {categories.map((c) => (
              <option key={c.key} value={c.key}>{c.title}</option>
            ))}
          </select>
        </div>
        <form onSubmit={handleAddSub} className="mb-4 flex flex-wrap items-end gap-3">
          <input className="input w-auto" placeholder="Nueva subcategoría" value={subForm.title} onChange={(e) => setSubForm({ ...subForm, title: e.target.value })} />
          <button type="submit" className="btn btn-success">Añadir</button>
        </form>
        <div className="divide-y divide-gray-100">
          {subsOf(subCat).map((s) => (
            <div key={s.id} className="py-2">
              {editSub?.id === s.id ? (
                <div className="grid gap-2 sm:grid-cols-3">
                  <input className="input" value={editSub.title} onChange={(e) => setEditSub({ ...editSub, title: e.target.value })} placeholder="Nombre" />
                  <input className="input" value={editSub.cover_image || ""} onChange={(e) => setEditSub({ ...editSub, cover_image: e.target.value })} placeholder="Miniatura (URL)" />
                  <input type="file" accept="image/*" className="input" onChange={(e) => setEditSubFile(e.target.files?.[0] || null)} />
                  <div className="flex gap-2 sm:col-span-3">
                    <button className="btn btn-primary" onClick={handleUpdateSub}>Guardar</button>
                    <button className="btn btn-outline" onClick={() => { setEditSub(null); setEditSubFile(null); }}>Cancelar</button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    {s.cover_image && <img src={s.cover_image} alt="" className="h-10 w-16 shrink-0 rounded object-cover" />}
                    <p className="min-w-0 break-words font-medium text-gray-800 dark:text-gray-100">{s.title}</p>
                  </div>
                  <div className="flex shrink-0 gap-2 self-end sm:self-auto">
                    <button
                      className="btn btn-outline btn-compact"
                      title="Editar subcategoría"
                      aria-label="Editar subcategoría"
                      onClick={() => setEditSub({ id: s.id, title: s.title, cover_image: s.cover_image || "" })}
                    >
                      <i className="ri-edit-line" aria-hidden="true" />
                      <span className="hidden md:inline">Editar</span>
                    </button>
                    <button
                      className="btn btn-danger btn-compact"
                      title="Borrar subcategoría"
                      aria-label="Borrar subcategoría"
                      onClick={() => handleDeleteSub(s.id)}
                    >
                      <i className="ri-delete-bin-line" aria-hidden="true" />
                      <span className="hidden md:inline">Borrar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {subsOf(subCat).length === 0 && <p className="py-2 text-sm text-gray-400">Esta categoría no tiene subcategorías.</p>}
        </div>
      </Section>

      {/* IMÁGENES */}
      <Section title="Imágenes" count={gallery.length}>
        <UploadImagePanel onUploaded={load} />
        <div className="mt-4 space-y-3">
          {Object.entries(grouped).map(([cat, subs]) => (
            <details key={cat} className="rounded border border-gray-100 p-3">
              <summary className="cursor-pointer font-medium capitalize">
                {cat}{" "}
                <span className="text-sm font-normal text-gray-400">
                  ({Object.values(subs).reduce((n, a) => n + a.length, 0)})
                </span>
              </summary>
              <div className="mt-3 space-y-3">
                {Object.entries(subs).map(([sub, imgs]) => (
                  <details key={sub || "general"} className="ml-1">
                    <summary className="cursor-pointer text-sm text-gray-600 dark:text-gray-400">
                      {sub || "General"} ({imgs.length})
                    </summary>
                    <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {imgs.map((it) => (
                        <div key={it.id} className="rounded-lg border border-gray-100 p-1">
                          <img src={it.image} alt="" className="h-28 w-full rounded object-cover" />
                          {editImg?.id === it.id ? (
                            <div className="mt-1 space-y-1">
                              <select className="input text-xs" value={editImg.category} onChange={(e) => setEditImg({ ...editImg, category: e.target.value, group_title: "" })}>
                                {categories.map((c) => (
                                  <option key={c.key} value={c.key}>{c.title}</option>
                                ))}
                              </select>
                              <select className="input text-xs" value={editImg.group_title} onChange={(e) => setEditImg({ ...editImg, group_title: e.target.value })}>
                                <option value="">Sin subcategoría</option>
                                {subsOf(editImg.category).map((s) => (
                                  <option key={s.id} value={s.title}>{s.title}</option>
                                ))}
                              </select>
                              <div className="flex justify-end gap-1">
                                <button
                                  onClick={handleSaveImage}
                                  className="btn btn-primary btn-compact"
                                  title="Guardar cambios"
                                  aria-label="Guardar cambios"
                                >
                                  <i className="ri-check-line" aria-hidden="true" />
                                  <span className="hidden md:inline">Guardar</span>
                                </button>
                                <button
                                  onClick={() => setEditImg(null)}
                                  className="btn btn-outline btn-compact"
                                  title="Cancelar"
                                  aria-label="Cancelar"
                                >
                                  <i className="ri-close-line" aria-hidden="true" />
                                  <span className="hidden md:inline">Cancelar</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-1 flex justify-end gap-1">
                              <button
                                onClick={() => setEditImg({ id: it.id, category: it.category, group_title: it.group_title || "" })}
                                className="btn btn-outline btn-compact"
                                title="Editar imagen"
                                aria-label="Editar imagen"
                              >
                                <i className="ri-edit-line" aria-hidden="true" />
                                <span className="hidden md:inline">Editar</span>
                              </button>
                              <button
                                onClick={() => handleDeleteImage(it)}
                                className="btn btn-danger btn-compact"
                                title="Quitar imagen"
                                aria-label="Quitar imagen"
                              >
                                <i className="ri-delete-bin-line" aria-hidden="true" />
                                <span className="hidden md:inline">Quitar</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            </details>
          ))}
          {gallery.length === 0 && <p className="text-sm text-gray-400">No hay imágenes.</p>}
        </div>
      </Section>

      {/* EVENTOS REALIZADOS */}
      <Section title="Eventos realizados" count={eventosRealizados.length}>
        {eventosRealizados.length === 0 ? (
          <p className="text-sm text-gray-400">
            No hay imágenes en la categoría «eventos-realizados». Se rellenan al borrar un evento (sus
            fotos pasan aquí) o al subirlas desde «Gestión de Archivos».
          </p>
        ) : (
          <div className="space-y-4">
            {eventosRealizados.map((ev) => (
              <div key={ev.name} className="rounded border border-gray-100 p-3 dark:border-gray-700">
                <p className="font-medium capitalize">
                  {ev.name} <span className="text-sm font-normal text-gray-400">({ev.items.length})</span>
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {ev.items.map((im) => (
                    <div key={im.id} className="rounded-lg border border-gray-100 p-1 dark:border-gray-700">
                      <img src={im.image} alt="" className="h-28 w-full rounded object-cover" />
                      <button onClick={() => handleDeleteImage(im)} className="btn btn-danger mt-1 w-full text-xs">Quitar</button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* VÍDEOS */}
      <Section title="Vídeos (YouTube)" count={videos.length}>
        <form onSubmit={handleAddVideo} className="mb-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" placeholder="URL del vídeo de YouTube" value={videoForm.url} onChange={(e) => setVideoForm({ ...videoForm, url: e.target.value })} />
            <input className="input" placeholder="Título" value={videoForm.title} onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })} />
          </div>
          <div className="mt-3">
            <button type="submit" className="btn btn-success" disabled={busy}>Añadir vídeo</button>
          </div>
        </form>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {videos.map((v) => (
            <div key={v.id} className="group relative overflow-hidden rounded-lg">
              <img src={`https://img.youtube.com/vi/${v.youtube_id}/hqdefault.jpg`} alt="" className="h-24 w-full object-cover" />
              <button onClick={() => handleDeleteVideo(v.id)} className="absolute right-1 top-1 hidden rounded-full bg-red-600 px-2 py-1 text-xs text-white group-hover:block">Quitar</button>
              <span className="absolute bottom-0 left-0 right-0 truncate bg-black/50 px-2 py-1 text-[10px] text-white">{v.title}</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
