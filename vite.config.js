import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 3000,
    // En desarrollo, redirige las APIs existentes del servidor (chat IA, medios)
    proxy: {
      "/api/chat-n8n": "http://localhost:5678",
      "/api/chat": "http://localhost:8099",
    },
  },
});
