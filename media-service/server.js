// ============================================================
// Villa de Ciria — servicio de medios (Cloudflare R2)
// Punto de entrada: middleware, montaje de routers y arranque.
// Se expone por Apache en /api/media.
// ============================================================
import "dotenv/config";
import express from "express";
import cors from "cors";
import { R2_BUCKET, MEDIA_PORT } from "./core.mjs";
import mediaRouter from "./routes/media.mjs";
import notifyRouter from "./routes/notify.mjs";
import chatRouter from "./routes/chat.mjs";
import accountRouter from "./routes/account.mjs";
import systemRouter from "./routes/system.mjs";
import ocrRouter from "./routes/ocr.mjs";
import whatsappRouter from "./routes/whatsapp.mjs";
import   socialRouter from "./routes/social.mjs";
import ogRouter from "./routes/og.mjs";
import ingestRouter from "./routes/ingest.mjs";

const app = express();
app.use(cors({
  origin: ["https://villadeciria.com", "https://www.villadeciria.com", "http://localhost:3000"],
}));
app.use(express.json({
  limit: "1mb",
  // Guarda el cuerpo en crudo para poder verificar la firma HMAC de OpenWA.
  verify: (req, _res, buf) => { req.rawBody = buf; },
}));

app.get("/health", (_req, res) => res.json({ ok: true, bucket: R2_BUCKET }));

app.use(mediaRouter);
app.use(notifyRouter);
app.use(chatRouter);
app.use(accountRouter);
app.use(systemRouter);
app.use(ocrRouter);
app.use(whatsappRouter);
app.use(socialRouter);
app.use(ogRouter);
app.use(ingestRouter);

// Manejo de errores (p. ej. imágenes demasiado grandes): responde JSON en vez
// de cortar la conexión, que el navegador mostraría como ERR_CONNECTION_RESET.
app.use((err, _req, res, _next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "El archivo es demasiado grande (máx. 25 MB)." });
  }
  if (err) return res.status(400).json({ error: err.message || "Petición no válida" });
  res.status(500).json({ error: "Error interno" });
});

app.listen(MEDIA_PORT, "127.0.0.1", () => {
  console.log(`Media service en http://127.0.0.1:${MEDIA_PORT} (bucket ${R2_BUCKET})`);
});
