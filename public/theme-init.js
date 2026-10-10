// Aplica el tema guardado antes de renderizar (evita el parpadeo).
// En fichero externo para poder quitar 'unsafe-inline' de la CSP.
(function () {
  try {
    if (localStorage.getItem("theme") === "dark") {
      document.documentElement.classList.add("dark");
    }
  } catch {
    /* ignorar */
  }
})();
