import { useState } from "react";
import { SOCIAL } from "@/lib/social";

const INSTAGRAM = SOCIAL.find((s) => s.label === "Instagram")?.href || "https://www.instagram.com/";

// Botones para compartir un enlace (y un texto) en redes, sin APIs.
// `url` es lo que se comparte (la imagen o la página); `text` el mensaje.
export default function ShareButtons({ url, text = "", compact = false, className = "" }) {
  const [copied, setCopied] = useState(false);
  const full = text ? `${text} ${url}` : url;
  const enc = encodeURIComponent;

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
      href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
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
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {links.map((l) => (
        <a
          key={l.key}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <i className={`${l.icon} text-base`} />
          {!compact && l.label}
        </a>
      ))}
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
      >
        <i className="ri-link text-base" />
        {copied ? "¡Copiado!" : compact ? "" : "Copiar"}
      </button>
    </div>
  );
}
