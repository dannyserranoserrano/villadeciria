// Registro de errores en tiempo de ejecución.
// Guarda los errores en memoria (window.__appErrors) y en consola,
// para que se puedan inspeccionar en los tests E2E y en el navegador.
const errors = [];
const MAX = 100;

export function logError(error, context = "app") {
  const entry = {
    time: new Date().toISOString(),
    context,
    message: (error && (error.message || error.reason?.message)) || String(error),
    stack: error && error.stack ? String(error.stack).split("\n").slice(0, 3).join(" ") : undefined,
  };
  errors.push(entry);
  if (errors.length > MAX) errors.shift();
  // eslint-disable-next-line no-console
  console.error("[app-error]", entry);
  return entry;
}

export function getErrors() {
  return errors.slice();
}

export function initErrorLogging() {
  if (typeof window === "undefined") return;
  window.__appErrors = errors;

  window.addEventListener("error", (ev) => {
    logError(ev.error || ev.message, "window.error");
  });
  window.addEventListener("unhandledrejection", (ev) => {
    logError(ev.reason, "unhandledrejection");
  });
}
