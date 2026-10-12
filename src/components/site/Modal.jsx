import { useEffect, useRef } from "react";

export default function Modal({ open, title, image, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4" onClick={onClose} role="presentation">
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title || "Diálogo"}
        className="relative max-h-[90vh] w-[90vw] max-w-2xl overflow-y-auto rounded-lg bg-white p-8 shadow-2xl outline-none dark:bg-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-700 hover:bg-primary hover:text-white"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <i className="ri-close-line text-2xl" />
        </button>
        <h3 className="mb-3 font-pacifico text-2xl text-gray-900 dark:text-gray-100">{title}</h3>
        {image && <img src={image} alt="" className="mb-4 max-h-60 rounded-lg object-cover shadow-md" />}
        <div className="space-y-3 text-gray-700 dark:text-gray-200">{children}</div>
      </div>
    </div>
  );
}
