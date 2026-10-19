import { useEffect, useState } from "react";
import { sendNotice, sendTestNotice } from "@/lib/media";
import { getNotifyStats } from "@/lib/siteApi";
import useFlash from "@/lib/useFlash";

// Envío de correos a suscriptores (antes página "Notificaciones"/"Avisos").
export default function EmailsPanel() {
  const [form, setForm] = useState({ subject: "", message: "" });
  const [stats, setStats] = useState(null);
  const { msg: result, error, setMsg: setResult, setError } = useFlash();
  const [testResult, setTestResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);

  const fmtSize = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
  const onPickFiles = (e) => {
    setFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };
  const removeFile = (i) => setFiles((xs) => xs.filter((_, j) => j !== i));

  useEffect(() => {
    getNotifyStats().then(setStats).catch(() => {});
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult("");
    setTestResult("");
    if (!window.confirm("¿Enviar este aviso a todos los suscriptores?")) return;
    setBusy(true);
    try {
      const r = await sendNotice(form.subject, form.message, files);
      setResult(`Enviado a ${r.sent} de ${r.total} suscriptores${files.length ? ` (${files.length} adjunto(s))` : ""}.`);
      setForm({ subject: "", message: "" });
      setFiles([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onTest = async () => {
    setError("");
    setTestResult("");
    try {
      const r = await sendTestNotice();
      setTestResult(`Prueba enviada a ${r.to}. Revisa también la carpeta de spam.`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4 text-center">
          <i className="ri-mail-line text-2xl text-primary" />
          <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">{stats?.subscribers ?? "—"}</div>
          <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Suscriptores (email)</div>
        </div>
        <div className="card p-4 text-center">
          <i className="ri-notification-3-line text-2xl text-primary" />
          <div className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">{stats?.push ?? "—"}</div>
          <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Push (PWA)</div>
        </div>
      </div>

      <h2 className="mt-6 mb-3 text-xl">Enviar un aviso manual</h2>
      <form onSubmit={onSubmit} className="card space-y-4 p-6">
        <div>
          <label className="label" htmlFor="subject">Asunto</label>
          <input id="subject" className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
        </div>
        <div>
          <label className="label" htmlFor="message">Mensaje</label>
          <textarea id="message" rows={8} className="input" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
        </div>
        <div>
          <label className="label" htmlFor="email-files">Adjuntos (opcional)</label>
          <input
            id="email-files"
            type="file"
            multiple
            className="input"
            onChange={onPickFiles}
          />
          <p className="mt-1 text-xs text-gray-400">Máximo 5 archivos y 15 MB en total (imágenes, vídeos o documentos).</p>
          {files.length > 0 && (
            <ul className="mt-2 space-y-1">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="flex min-w-0 items-center gap-1">
                    <i className="ri-attachment-line shrink-0" />
                    <span className="truncate">{f.name}</span>
                    <span className="shrink-0 text-xs text-gray-400">({fmtSize(f.size)})</span>
                  </span>
                  <button
                    type="button"
                    className="shrink-0 text-red-600 hover:text-red-700 dark:text-red-400"
                    onClick={() => removeFile(i)}
                    title="Quitar adjunto"
                  >
                    <i className="ri-close-line" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {result && <p className="text-sm text-emerald-600 dark:text-emerald-400">{result}</p>}
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Enviando…" : "Enviar aviso"}
          </button>
          <button type="button" className="btn btn-outline" onClick={onTest}>
            <i className="ri-send-plane-line" /> Enviar prueba a mi correo
          </button>
        </div>
        {testResult && <p className="text-sm text-emerald-600 dark:text-emerald-400">{testResult}</p>}
      </form>
    </div>
  );
}
