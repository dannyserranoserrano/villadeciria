import { useEffect, useState } from "react";

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
    if (standalone || localStorage.getItem("pwa_dismissed")) return;

    const onBip = (e) => {
      e.preventDefault();
      setDeferred(e);
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  if (!show) return null;

  return (
    <div className="fixed left-4 right-4 top-20 z-[950] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-gray-900/95 p-4 text-white shadow-2xl backdrop-blur sm:left-auto sm:right-4 sm:mx-0">
      <i className="ri-download-2-line text-2xl text-primary-light" />
      <div className="flex-1 text-sm">
        <b>Instala Villa de Ciria</b>
        <p className="text-white/70">Añádela a tu pantalla de inicio.</p>
      </div>
      <button
        className="rounded-button bg-primary px-3 py-2 text-sm font-medium hover:bg-primary-dark"
        onClick={async () => {
          deferred?.prompt();
          setShow(false);
        }}
      >
        Instalar
      </button>
      <button
        className="text-white/60 hover:text-white"
        aria-label="Ahora no"
        onClick={() => {
          localStorage.setItem("pwa_dismissed", "1");
          setShow(false);
        }}
      >
        <i className="ri-close-line text-xl" />
      </button>
    </div>
  );
}
