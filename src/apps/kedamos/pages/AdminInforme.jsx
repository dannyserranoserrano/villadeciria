import { useEffect, useState } from "react";
import { getSocialReport, sendSocialReport } from "@/lib/media";
import useFlash from "@/lib/useFlash";
import Flash from "@/components/admin/Flash";
import BackButton from "@/components/layout/BackButton";

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "";

function PostsTable({ posts, extra }) {
  if (!posts || !posts.length) return <p className="text-sm text-gray-500 dark:text-gray-400">Sin publicaciones recientes.</p>;
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-gray-500 dark:text-gray-400">
          <th className="py-1">Fecha</th>
          <th className="py-1">Publicación</th>
          <th className="py-1 text-center">👍</th>
          <th className="py-1 text-center">💬</th>
          {extra && <th className="py-1 text-center">↗️</th>}
        </tr>
      </thead>
      <tbody>
        {posts.map((p, i) => (
          <tr key={i} className="border-t border-gray-100 dark:border-gray-800">
            <td className="py-1.5 whitespace-nowrap text-gray-500 dark:text-gray-400">{fmtDate(p.date)}</td>
            <td className="py-1.5">
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-gray-700 hover:text-primary dark:text-gray-200">
                {p.text || "(sin texto)"}
              </a>
            </td>
            <td className="py-1.5 text-center">{p.likes}</td>
            <td className="py-1.5 text-center">{p.comments}</td>
            {extra && <td className="py-1.5 text-center">{p.shares ?? "—"}</td>}
          </tr>
        ))}
      </tbody>
      </table>
    </div>
  );
}

export default function AdminInforme() {
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const { msg, error, setMsg, setError, reset } = useFlash();

  const load = () => {
    reset();
    getSocialReport()
      .then(setReport)
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const onSend = async () => {
    reset();
    setBusy(true);
    try {
      const r = await sendSocialReport();
      setMsg(`Informe enviado por correo a ${r.to}.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const fb = report?.facebook;
  const ig = report?.instagram;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton fallback="/admin" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Informe de redes</h1>
        <div className="flex gap-2">
          <button type="button" className="btn btn-outline" onClick={load}>
            <i className="ri-refresh-line" /> Actualizar
          </button>
          <button type="button" className="btn btn-primary" onClick={onSend} disabled={busy}>
            <i className="ri-mail-send-line" /> {busy ? "Enviando…" : "Enviar por correo"}
          </button>
        </div>
      </div>
      <p className="mt-2 text-gray-600 dark:text-gray-400">
        Resumen de Facebook e Instagram (seguidores, alcance y últimas publicaciones). Se envía solo
        cada semana si está activado.
      </p>

      <Flash msg={msg} error={error} className="mt-3" />
      {!report && !error && <p className="mt-4 text-gray-400">Cargando…</p>}

      {fb && (
        <div className="card mt-6 p-6">
          <h2 className="flex items-center gap-2 text-xl">
            <i className="ri-facebook-fill text-primary" /> Facebook
          </h2>
          {fb.error ? (
            <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">No disponible.</p>
          ) : (
            <>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {fb.name} · Seguidores: <b className="text-gray-800 dark:text-gray-100">{fb.followers}</b>
                {fb.mediaViews != null && <> · Visualizaciones (último día): <b>{fb.mediaViews}</b></>}
              </p>
              <PostsTable posts={fb.posts} extra />
            </>
          )}
        </div>
      )}

      {ig && (
        <div className="card mt-4 p-6">
          <h2 className="flex items-center gap-2 text-xl">
            <i className="ri-instagram-line text-primary" /> Instagram
          </h2>
          {ig.error ? (
            <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">No disponible.</p>
          ) : (
            <>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                @{ig.username} · Seguidores: <b className="text-gray-800 dark:text-gray-100">{ig.followers}</b> ·
                Publicaciones: <b>{ig.media}</b>
                {ig.reach28 != null && <> · Alcance (28 días): <b>{ig.reach28}</b></>}
              </p>
              <PostsTable posts={ig.posts} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
