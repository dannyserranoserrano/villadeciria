// Recuperación ante chunks antiguos: si una página abierta antes de un
// despliegue intenta cargar un archivo JS que ya no existe, el servidor puede
// devolver el index.html con MIME text/html. En vez de dejar la pantalla en
// blanco, recargamos una vez con un parámetro que evita la caché del documento.

const RELOAD_KEY = "villadeciria-chunk-reload-at";
const RELOAD_WINDOW = 15000;

function isChunkError(message) {
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Failed to load module script|MIME type of "text\/html"/i.test(
    String(message || ""),
  );
}

export function freshReload(force = false) {
  if (!force) {
    try {
      const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
      if (Date.now() - last < RELOAD_WINDOW) return false;
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch {
      /* sessionStorage puede no estar disponible */
    }
  }

  try {
    const url = new URL(window.location.href);
    url.searchParams.set("_v", String(Date.now()));
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
  return true;
}

export function initChunkRecovery() {
  if (typeof window === "undefined") return;

  // Limpia el parámetro de recarga para que no quede en la barra de direcciones.
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has("_v")) {
      url.searchParams.delete("_v");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  } catch {
    /* ignore */
  }

  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    freshReload();
  });

  window.addEventListener("unhandledrejection", (event) => {
    const message = event.reason?.message || String(event.reason || "");
    if (isChunkError(message) && freshReload()) event.preventDefault();
  });

  window.addEventListener(
    "error",
    (event) => {
      if (isChunkError(event.message)) freshReload();
    },
    true,
  );
}
