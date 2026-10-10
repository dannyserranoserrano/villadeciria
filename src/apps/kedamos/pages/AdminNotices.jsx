import { useState } from "react";
import { sendNotice } from "@/lib/media";

export default function AdminNotices() {
  const [form, setForm] = useState({ subject: "", message: "" });
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult("");
    if (!window.confirm("¿Enviar este aviso a todos los suscriptores?")) return;
    setBusy(true);
    try {
      const r = await sendNotice(form.subject, form.message);
      setResult(`Enviado a ${r.sent} de ${r.total} suscriptores.`);
      setForm({ subject: "", message: "" });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-2 text-3xl">Avisos por email</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        Envía un correo informativo (novedades, eventos, notificaciones) a los usuarios suscritos.
      </p>

      <form onSubmit={onSubmit} className="card space-y-4 p-6">
        <div>
          <label className="label" htmlFor="subject">Asunto</label>
          <input id="subject" className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
        </div>
        <div>
          <label className="label" htmlFor="message">Mensaje</label>
          <textarea id="message" rows={8} className="input" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
        </div>
        {result && <p className="text-sm text-emerald-600">{result}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Enviando…" : "Enviar aviso"}
        </button>
      </form>
    </div>
  );
}
