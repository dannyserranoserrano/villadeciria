import { useEffect, useMemo, useState } from "react";
import {
  addGalleryCategory,
  addGalleryImage,
  addVideo,
  deleteGalleryCategory,
  deleteGalleryImage,
  deleteVideo,
  getGallery,
  getGalleryCategories,
  getVideos,
} from "@/lib/siteApi";
import { uploadImage } from "@/lib/media";

function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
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
  const [categories, setCategories] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [videos, setVideos] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [catForm, setCatForm] = useState({ title: "", description: "", cover_image: "" });
  const [catFile, setCatFile] = useState(null);
  const [imgForm, setImgForm] = useState({ category: "", group_title: "" });
  const [imgFile, setImgFile] = useState(null);
  const [videoForm, setVideoForm] = useState({ url: "", title: "" });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [c, g, v] = await Promise.all([getGalleryCategories(), getGallery(), getVideos()]);
      setCategories(c);
      setGallery(g);
      setVideos(v);
      setImgForm((f) => ({ ...f, category: f.category || c[0]?.key || "" }));
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);

  // Agrupar imágenes por categoría y subgrupo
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

  const flash = (msg) => {
    setMessage(msg);
    setError("");
    setTimeout(() => setMessage(""), 4000);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    setError("");
    if (!catForm.title) return setError("El título es obligatorio.");
    setBusy(true);
    try {
      let cover = catForm.cover_image;
      if (catFile) cover = (await uploadImage(catFile, "categorias")).url;
      await addGalleryCategory({
        key: slugify(catForm.title),
        title: catForm.title,
        description: catForm.description,
        cover_image: cover,
        position: categories.length,
      });
      setCatForm({ title: "", description: "", cover_image: "" });
      setCatFile(null);
      flash("Categoría creada.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (key) => {
    if (!window.confirm(`¿Borrar la categoría "${key}"? (las imágenes seguirán existiendo)`)) return;
    try {
      await deleteGalleryCategory(key);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUploadImage = async (e) => {
    e.preventDefault();
    setError("");
    if (!imgFile) return setError("Selecciona una imagen.");
    if (!imgForm.category) return setError("Selecciona una categoría.");
    setBusy(true);
    try {
      const { url } = await uploadImage(imgFile, imgForm.category);
      await addGalleryImage({ category: imgForm.category, group_title: imgForm.group_title, image: url });
      setImgFile(null);
      setImgForm((f) => ({ ...f, group_title: "" }));
      flash("Imagen subida y añadida a la galería.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteImage = async (id) => {
    if (!window.confirm("¿Quitar esta imagen de la galería?")) return;
    try {
      await deleteGalleryImage(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddVideo = async (e) => {
    e.preventDefault();
    setError("");
    const id = parseYouTubeId(videoForm.url);
    if (!id) return setError("URL de YouTube no válida.");
    setBusy(true);
    try {
      await addVideo({ youtube_id: id, title: videoForm.title || "Vídeo" });
      setVideoForm({ url: "", title: "" });
      flash("Vídeo añadido.");
      await load();
    } catch (err) {
      setError(err.message);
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
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-3xl">Galería (administración)</h1>
      {message && <p className="mb-4 rounded bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
      {error && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {/* CATEGORÍAS */}
      <Section title="Categorías" count={categories.length}>
        <form onSubmit={handleAddCategory} className="mb-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" placeholder="Título (p. ej. Fotos antiguas)" value={catForm.title} onChange={(e) => setCatForm({ ...catForm, title: e.target.value })} />
            <input className="input" placeholder="Descripción" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
            <input className="input" placeholder="Imagen de portada (URL)" value={catForm.cover_image} onChange={(e) => setCatForm({ ...catForm, cover_image: e.target.value })} />
            <input type="file" accept="image/*" className="input" onChange={(e) => setCatFile(e.target.files?.[0] || null)} />
          </div>
          <div className="mt-3">
            <button type="submit" className="btn btn-success" disabled={busy}>Crear categoría</button>
          </div>
        </form>
        <div className="divide-y divide-gray-100">
          {categories.map((c) => (
            <div key={c.key} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                {c.cover_image && <img src={c.cover_image} alt="" className="h-10 w-16 rounded object-cover" />}
                <div>
                  <p className="font-medium text-gray-800">{c.title}</p>
                  <p className="text-xs text-gray-400">{c.key}</p>
                </div>
              </div>
              <button onClick={() => handleDeleteCategory(c.key)} className="btn btn-danger">Borrar</button>
            </div>
          ))}
          {categories.length === 0 && <p className="py-2 text-sm text-gray-400">No hay categorías.</p>}
        </div>
      </Section>

      {/* SUBIR IMAGEN */}
      <Section title="Subir imagen">
        <form onSubmit={handleUploadImage}>
          <div className="grid gap-3 sm:grid-cols-3">
            <select className="input" value={imgForm.category} onChange={(e) => setImgForm({ ...imgForm, category: e.target.value })}>
              <option value="">Categoría…</option>
              {categories.map((c) => (
                <option key={c.key} value={c.key}>{c.title}</option>
              ))}
            </select>
            <input className="input" placeholder="Subgrupo (opcional, p. ej. Agosto)" value={imgForm.group_title} onChange={(e) => setImgForm({ ...imgForm, group_title: e.target.value })} />
            <input type="file" accept="image/*" className="input" onChange={(e) => setImgFile(e.target.files?.[0] || null)} />
          </div>
          <div className="mt-3">
            <button type="submit" className="btn btn-success" disabled={busy}>Subir a Cloudflare R2</button>
          </div>
        </form>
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

      {/* IMÁGENES (por categoría y subcategoría) */}
      <Section title="Imágenes" count={gallery.length}>
        <div className="space-y-3">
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
                    <summary className="cursor-pointer text-sm text-gray-600">
                      {sub || "General"} ({imgs.length})
                    </summary>
                    <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {imgs.map((it) => (
                        <div key={it.id} className="group relative overflow-hidden rounded-lg">
                          <img src={it.image} alt="" className="h-28 w-full object-cover" />
                          <button onClick={() => handleDeleteImage(it.id)} className="absolute right-1 top-1 hidden rounded-full bg-red-600 px-2 py-1 text-xs text-white group-hover:block">Quitar</button>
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
    </div>
  );
}
