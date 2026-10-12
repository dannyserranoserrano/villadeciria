import { useState } from "react";
import { generateSocialCaption } from "@/lib/media";
import ShareButtons from "@/components/site/ShareButtons";

// «Redactor» para redes: genera un texto con IA (a partir de un título y una
// descripción), permite editarlo, copiarlo y compartirlo (Facebook/X/WhatsApp).
// `imageUrl` (opcional) ofrece un enlace de descarga para subir a Instagram.
export default function SocialComposer({ title = "", description = "", url, imageUrl }) {
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const gen = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await generateSocialCaption(title, description);
      setCaption(r.caption || "");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="mt-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-outline" onClick={gen} disabled={busy}>
          <i className="ri-magic-line" /> {busy ? "Redactando…" : "Redactar para redes"}
        </button>
        {imageUrl && (
          <a
            href={imageUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline"
          >
            <i className="ri-download-line" /> Descargar imagen
          </a>
        )}
        <a
          href="https://www.instagram.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline"
        >
          <i className="ri-instagram-line" /> Publicar en Instagram
        </a>
      </div>
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        En Instagram no hay enlace de compartir: descarga la imagen, copia el texto y publícala desde
        la app (o desde la web).
      </p>
      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {caption && (
        <>
          <textarea
            rows={4}
            className="input mt-3"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-outline" onClick={copy}>
              <i className="ri-file-copy-line" /> {copied ? "¡Copiado!" : "Copiar texto"}
            </button>
            <ShareButtons url={imageUrl || url} text={caption} />
          </div>
        </>
      )}
    </div>
  );
}
