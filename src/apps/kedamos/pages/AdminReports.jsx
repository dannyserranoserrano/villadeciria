import { useEffect, useState } from "react";
import {
  deleteImagesByUrl,
  deleteModerationFlag,
  deleteReport,
  getModerationFlags,
  getReports,
  resolveModerationFlag,
  resolveReport,
} from "@/lib/siteApi";
import BackButton from "@/components/layout/BackButton";

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [flags, setFlags] = useState([]);
  const [error, setError] = useState("");

  const load = () =>
    Promise.all([getReports(), getModerationFlags()])
      .then(([rs, fs]) => {
        setReports(rs);
        setFlags(fs);
      })
      .catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (r) => {
    if (!window.confirm("¿Eliminar esta imagen de la galería/eventos?")) return;
    try {
      await deleteImagesByUrl(r.image);
      await resolveReport(r.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResolve = async (r) => {
    try {
      await resolveReport(r.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDismiss = async (r) => {
    try {
      await deleteReport(r.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const flagDelete = async (f) => {
    if (!window.confirm("¿Eliminar esta imagen (galería/eventos)?")) return;
    try {
      await deleteImagesByUrl(f.image);
      await resolveModerationFlag(f.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const flagDismiss = async (f) => {
    try {
      await deleteModerationFlag(f.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <BackButton fallback="/admin" />
      <h1 className="mb-2 text-3xl">Reportes de contenido</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">Imágenes reportadas por los usuarios para su revisión.</p>
      {error && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p>}

      {reports.length === 0 ? (
        <p className="text-gray-400">No hay reportes pendientes.</p>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <div key={r.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
              <img src={r.image} alt="" className="h-40 w-full rounded object-cover sm:w-56" />
              <div className="flex-1">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  <i className="ri-flag-line mr-1 text-red-500" /> {new Date(r.created_at).toLocaleString("es")}
                </p>
                <p className="mt-1 text-gray-800 dark:text-gray-100"><strong>Motivo:</strong> {r.reason || "—"}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn btn-danger" onClick={() => handleDelete(r)}>Eliminar imagen</button>
                  <button className="btn btn-outline" onClick={() => handleResolve(r)}>Marcar resuelto</button>
                  <button className="btn btn-outline" onClick={() => handleDismiss(r)}>Descartar</button>
                  <a href={r.image} target="_blank" rel="noopener" className="btn btn-outline">Ver imagen</a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Moderación automática con IA de visión */}
      <h2 className="mt-12 text-2xl">Moderación automática (IA)</h2>
      <p className="mb-4 mt-1 text-gray-600 dark:text-gray-400">
        Imágenes marcadas automáticamente como posibles sensibles (desnudos, violencia o menores).
      </p>
      {flags.length === 0 ? (
        <p className="text-gray-400">No hay avisos de moderación.</p>
      ) : (
        <div className="space-y-4">
          {flags.map((f) => (
            <div key={f.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
              <img src={f.image} alt="" className="h-40 w-full rounded object-cover sm:w-56" />
              <div className="flex-1">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  <i className="ri-robot-2-line mr-1 text-amber-500" /> {new Date(f.created_at).toLocaleString("es")}
                </p>
                <p className="mt-1 text-gray-800 dark:text-gray-100"><strong>Motivo:</strong> {f.reason || "—"}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn btn-danger" onClick={() => flagDelete(f)}>Eliminar imagen</button>
                  <button className="btn btn-outline" onClick={() => flagDismiss(f)}>Descartar aviso</button>
                  <a href={f.image} target="_blank" rel="noopener" className="btn btn-outline">Ver imagen</a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
