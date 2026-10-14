import { useState } from "react";
import { SOCIAL } from "@/lib/social";

const INSTAGRAM = SOCIAL.find((s) => s.label === "Instagram")?.href || "https://www.instagram.com/";
const THREADS = SOCIAL.find((s) => s.label === "Threads")?.href || "https://www.threads.net/";

// Botones para compartir un enlace (y un texto) en redes, sin APIs.
// `url` es lo que se comparte (la imagen o la página); `text` el mensaje.
export default function ShareButtons({ url, text = "", compact = false, className = "" }) {
  const [copied, setCopied] = useState(false);
  const [fbHint, setFbHint] = useState(false);
  const full = text ? `${text} ${url}` : url;
  const enc = encodeURIComponent;

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      return false;
    }
  };

  const onCopy = async () => {
    if (await copy(full)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  // Facebook no admite el texto en el enlace: lo copiamos para que se pegue.
  const onFacebook = async () => {
    if (!text) return;
    if (await copy(text)) {
      setFbHint(true);
      setTimeout(() => setFbHint(false), 4000);
    }
  };

  const links = [
    {
      key: "whatsapp",
      icon: "ri-whatsapp-line",
      label: "WhatsApp",
      href: `https://wa.me/?text=${enc(full)}`,
    },
    {
      key: "facebook",
      icon: "ri-facebook-fill",
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}${text ? `&quote=${enc(text)}` : ""}`,
      onClick: onFacebook,
    },
    {
      key: "x",
      icon: "ri-twitter-x-fill",
      label: "X",
      href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(text)}`,
    },
    {
      key: "instagram",
      icon: "ri-instagram-line",
      label: "Instagram",
      href: INSTAGRAM,
    },
    {
      key: "threads",
      icon: "ri-threads-line",
      label: "Threads",
      href: THREADS,
    },
  ];

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2">
        {links.map((l) => (
          <a
            key={l.key}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={l.onClick}
            className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <i className={`${l.icon} text-base`} />
            {!compact && l.label}
          </a>
        ))}
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <i className="ri-link text-base" />
          {copied ? "¡Copiado!" : compact ? "" : "Copiar"}
        </button>
      </div>
      {fbHint && (
        <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
          Texto copiado: pégalo en Facebook (no admite rellenarlo automáticamente).
        </p>
      )}
    </div>
  );
}
