// Recuperación temprana si el navegador conserva un index.html antiguo y los
// archivos JS de esa versión ya no existen. Se carga antes del módulo principal
// para poder reaccionar incluso si falla el propio entrypoint.
(function () {
  var KEY = "villadeciria-chunk-reload-at";
  var WINDOW_MS = 15000;

  function isChunkError(message) {
    return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Failed to load module script|MIME type of "text\/html"/i.test(
      String(message || ""),
    );
  }

  function freshReload(force) {
    if (!force) {
      try {
        var last = Number(sessionStorage.getItem(KEY) || 0);
        if (Date.now() - last < WINDOW_MS) return false;
        sessionStorage.setItem(KEY, String(Date.now()));
      } catch (error) {
        /* sessionStorage no disponible */
      }
    }

    try {
      var url = new URL(window.location.href);
      url.searchParams.set("_v", String(Date.now()));
      window.location.replace(url.toString());
    } catch (error) {
      window.location.reload();
    }
    return true;
  }

  function showFallback() {
    var root = document.getElementById("root");
    if (!root || root.childElementCount) return;
    root.innerHTML = "";
    var box = document.createElement("div");
    box.style.cssText = "min-height:70vh;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:Montserrat,Arial,sans-serif;color:#374151";
    var inner = document.createElement("div");
    var title = document.createElement("h1");
    title.textContent = "No se ha podido cargar la página";
    title.style.cssText = "font-size:1.5rem;margin:0 0 8px";
    var text = document.createElement("p");
    text.textContent = "Puede que la web se haya actualizado mientras la tenías abierta. Recarga para continuar.";
    text.style.cssText = "margin:0 0 16px";
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = "Recargar";
    button.style.cssText = "border:0;border-radius:10px;background:#2563eb;color:#fff;padding:10px 18px;font-size:1rem;cursor:pointer";
    button.addEventListener("click", function () {
      freshReload(true);
    });
    inner.appendChild(title);
    inner.appendChild(text);
    inner.appendChild(button);
    box.appendChild(inner);
    root.appendChild(box);
  }

  window.__appBooted = false;
  window.__chunkRecovery = { freshReload: freshReload, isChunkError: isChunkError };

  window.addEventListener("load", function () {
    setTimeout(function () {
      if (window.__appBooted) return;
      var root = document.getElementById("root");
      if (!root || root.childElementCount === 0) {
        if (!freshReload()) showFallback();
      }
    }, 2000);
  });

  // Quita el parámetro de recarga una vez cargada la página.
  try {
    var current = new URL(window.location.href);
    if (current.searchParams.has("_v")) {
      current.searchParams.delete("_v");
      window.history.replaceState({}, "", current.pathname + current.search + current.hash);
    }
  } catch (error) {
    /* ignore */
  }

  window.addEventListener("vite:preloadError", function (event) {
    event.preventDefault();
    freshReload();
  });

  window.addEventListener("unhandledrejection", function (event) {
    var message = event.reason && event.reason.message ? event.reason.message : String(event.reason || "");
    if (isChunkError(message) && freshReload()) event.preventDefault();
  });

  window.addEventListener(
    "error",
    function (event) {
      if (isChunkError(event.message)) freshReload();
    },
    true,
  );
})();
