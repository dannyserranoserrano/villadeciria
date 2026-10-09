import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/villa.css";
import App from "./App.jsx";
import { initErrorLogging } from "./lib/logger";

initErrorLogging();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
