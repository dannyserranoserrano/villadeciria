import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/villa.css";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary";
import { initErrorLogging } from "./lib/logger";
import { initChunkRecovery } from "./lib/chunkRecovery";

initErrorLogging();
initChunkRecovery();
window.__appBooted = true;

// El navegador no debe restaurar la posición al volver atrás/adelante: de eso
// se encarga ScrollToHash (arriba, o a la sección si hay #ancla).
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

// Service worker (notificaciones push / PWA)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
