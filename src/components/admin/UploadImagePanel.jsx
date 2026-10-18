import { useEffect, useState } from "react";
import { addGalleryImage, getGalleryCategories, getSubcategories } from "@/lib/siteApi";
import { uploadImageDirect } from "@/lib/media";
import useFlash from "@/lib/useFlash";

// Subida de imágenes a la galería (antes dentro de Galería; ahora en Multimedia).
export default function UploadImagePanel({ onUploaded }) {
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [form, setForm] = useState({ category: "", group_title: "" });
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const { msg, error, setError, ok, fail } = useFlash();

  useEffect(() => {
    Promise.all([getGalleryCategories(), getSubcategories()])
      .then(([c, s]) => {
        setCategories(c);
        setSubcategories(s);
        setForm((f) => ({ ...f, category: f.category || c[0]?.key || "" }));
      })
      .catch((e) => setError(e.message));
  }, [setError]);

  const subsOf = (cat) => subcategories.filter((s) => s.category === cat);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!files.length) return setError("Selecciona al menos una imagen.");
    if (!form.category) return setError("Selecciona una categoría.");
    setBusy(true);
    let done = 0;
    try {
      for (const file of files) {
        try {
          const { url } = await uploadImageDirect(file, form.category);
          await addGalleryImage({ category: form.category, group_title: form.group_title, image: url });
          done++;
        } catch (err) {
          setError(`${file.name}: ${err.message}`);
        }
      }
      setFiles([]);
      setForm((f) => ({ ...f, group_title: "" }));
      ok(`Imagen(es) subida(s): ${done}/${files.length}.`, 4000);
      onUploaded?.();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
        Sube imágenes a la galería (se convierten a WebP y van a Cloudflare R2).
      </p>
      {msg && <p className="mb-3 rounded bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{msg}</p>}
      {error && <p className="mb-3 rounded bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p>}
      <form onSubmit={onSubmit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            className="input"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value, group_title: "" })}
          >
            <option value="">Categoría…</option>
            {categories.map((c) => (
              <option key={c.key} value={c.key}>{c.title}</option>
            ))}
          </select>
          <select className="input" value={form.group_title} onChange={(e) => setForm({ ...form, group_title: e.target.value })}>
            <option value="">Subcategoría (opcional)…</option>
            {subsOf(form.category).map((s) => (
              <option key={s.id} value={s.title}>{s.title}</option>
            ))}
          </select>
          <input type="file" accept="image/*" multiple className="input" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
        </div>
        <div className="mt-3">
          <button type="submit" className="btn btn-success" disabled={busy}>
            {busy ? "Subiendo…" : "Subir a Cloudflare R2"}
          </button>
        </div>
      </form>
    </div>
  );
}
