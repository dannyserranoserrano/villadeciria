import { useEffect, useState } from "react";
import { addGalleryImage, deleteGalleryImage, getGallery } from "@/lib/siteApi";
import { uploadImage } from "@/lib/media";

export default function AdminGallery() {
  const [category, setCategory] = useState("calles");
  const [groupTitle, setGroupTitle] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [items, setItems] = useState([]);

  const load = () => getGallery().then(setItems).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!file) return setError("Selecciona una imagen.");
    setBusy(true);
    try {
      const { url } = await uploadImage(file, category);
      await addGalleryImage({ category, group_title: groupTitle, image: url });
      setFile(null);
      setGroupTitle("");
      setMessage("Imagen subida y añadida a la galería.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("¿Quitar esta imagen de la galería?")) return;
    try {
      await deleteGalleryImage(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-3xl">Galería (administración)</h1>

      <form onSubmit={handleUpload} className="card mb-8 grid gap-3 p-6 sm:grid-cols-3">
        <div>
          <label className="label">Categoría</label>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="calles">Calles</option>
            <option value="paisajes">Paisajes</option>
            <option value="festividades">Festividades</option>
          </select>
        </div>
        <div>
          <label className="label">Subgrupo (opcional)</label>
          <input className="input" placeholder="p. ej. Agosto" value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} />
        </div>
        <div>
          <label className="label">Imagen</label>
          <input type="file" accept="image/*" className="input" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </div>
        <div className="sm:col-span-3 flex items-center gap-3">
          <button type="submit" className="btn btn-success" disabled={busy}>
            {busy ? "Subiendo…" : "Subir a Cloudflare R2"}
          </button>
          {message && <span className="text-sm text-emerald-600">{message}</span>}
          {error && <span className="text-sm text-red-600">{error}</span>}
        </div>
      </form>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((it) => (
          <div key={it.id} className="group relative overflow-hidden rounded-lg">
            <img src={it.image} alt="" className="h-32 w-full object-cover" />
            <button
              onClick={() => handleDelete(it.id)}
              className="absolute right-1 top-1 hidden rounded-full bg-red-600 px-2 py-1 text-xs text-white group-hover:block"
            >
              Quitar
            </button>
            <span className="absolute bottom-0 left-0 right-0 bg-black/50 px-2 py-1 text-[10px] text-white">
              {it.category}{it.group_title ? ` · ${it.group_title}` : ""}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
