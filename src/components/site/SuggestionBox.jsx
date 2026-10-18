import { useState } from "react";
import { sendSuggestion } from "@/lib/media";
import Turnstile, { turnstileEnabled } from "@/components/site/Turnstile";

// Buzón de sugerencias: cualquiera puede escribirnos; llega al correo del pueblo.
// Si `bare` es true, se omite la tarjeta y el título (se usa dentro de un modal).
export default function SuggestionBox({ bare = false }) {
  const [form, setForm] = useState({ name: "", email: "", message: "", website: "" });
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaNonce, setCaptchaNonce] = useState(0);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (turnstileEnabled && !captchaToken) {
      setError("Completa la verificación de seguridad.");
      return;
    }
    setBusy(true);
    try {
      await sendSuggestion({ ...form, captchaToken });
      setSent(true);
      setForm({ name: "", email: "", message: "", website: "" });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setCaptchaToken(null);
      setCaptchaNonce((n) => n + 1);
    }
  };

  const inner = (
    <>
      {!bare && (
        <h2 className="flex items-center gap-2 text-xl">
          <i className="ri-lightbulb-line text-primary" /> Buzón de sugerencias
        </h2>
      )}
      <p className={`${bare ? "" : "mt-1"} text-sm text-gray-600 dark:text-gray-400`}>
        ¿Se te ocurre algo para mejorar la web, has visto un error o quieres contarnos algo? Escríbenos
        y lo leeremos. También puedes escribirnos a{" "}
        <a href="mailto:villadeciria@gmail.com" className="font-medium text-primary underline">
          villadeciria@gmail.com
        </a>
        .
      </p>

      {sent ? (
        <p className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
          ¡Gracias! Hemos recibido tu mensaje. Si nos has dejado tu correo, te responderemos.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="sg-name">Tu nombre (opcional)</label>
              <input
                id="sg-name"
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="sg-email">Tu correo (opcional)</label>
              <input
                id="sg-email"
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="sg-msg">Tu sugerencia o mensaje</label>
            <textarea
              id="sg-msg"
              rows={5}
              className="input"
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>
          {/* Campo trampa anti-bots (oculto para personas) */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
          />
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <Turnstile onVerify={setCaptchaToken} resetKey={captchaNonce} />
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Enviando…" : "Enviar sugerencia"}
          </button>
        </form>
      )}
    </>
  );

  return bare ? inner : <div className="card p-6">{inner}</div>;
}
