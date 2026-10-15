// OCR de carteles con IA de visión → actos para el calendario + aviso.
import express from "express";
import { upload, toWebp, requireAdmin, rateLimit, VISION_API_URL, VISION_API_KEY, VISION_MODEL } from "../core.mjs";
import { PUBLIC_URL } from "../site.mjs";

const router = express.Router();

async function analyzePoster(buffer) {
  const year = new Date().getFullYear();
  const prompt =
    "Analiza esta imagen de un cartel de fiestas/eventos del pueblo. Extrae TODOS los actos con su " +
    "fecha, hora y lugar, y redacta un aviso para el grupo de WhatsApp del pueblo. Devuelve SOLO un " +
    'JSON válido (sin markdown) con esta forma exacta: {"events":[{"name":"...","date":"YYYY-MM-DD",' +
    '"time":"HH:MM","place":"...","description":"..."}],"notice":"texto del aviso"}. ' +
    `Usa el año ${year} si el cartel no lo indica. Si no hay hora pon null; si no hay lugar pon "". ` +
    'El "notice" debe ser cercano y en español, de 2 a 5 líneas, con emojis moderados, resumiendo los actos principales.';
  const r = await fetch(VISION_API_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${VISION_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: VISION_MODEL,
      max_tokens: 1800,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: `data:image/webp;base64,${buffer.toString("base64")}` } },
          ],
        },
      ],
    }),
  });
  const d = await r.json();
  let txt = String(d.choices?.[0]?.message?.content || "").trim();
  txt = txt.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
  let parsed;
  try {
    parsed = JSON.parse(txt);
  } catch {
    const m = txt.match(/\{[\s\S]*\}/);
    if (!m) throw new Error("La IA no devolvió un resultado válido");
    parsed = JSON.parse(m[0]);
  }
  const list = Array.isArray(parsed?.events) ? parsed.events : Array.isArray(parsed) ? parsed : [];
  const events = list
    .map((e) => ({
      name: String(e.name || e.title || "").slice(0, 120),
      date: /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : null,
      time: /^\d{2}:\d{2}$/.test(e.time) ? e.time : null,
      place: String(e.place || e.lugar || "").slice(0, 120),
      description: String(e.description || "").slice(0, 500),
    }))
    .filter((e) => e.name);
  const noticeRaw = String(parsed?.notice || "").slice(0, 1500);
  const notice = noticeRaw.includes(PUBLIC_URL) ? noticeRaw : `${noticeRaw}\n\n${PUBLIC_URL}`.trim();
  return { events, notice };
}

router.post("/ocr-poster", requireAdmin, rateLimit({ max: 20 }), upload.single("file"), async (req, res) => {
  try {
    if (!VISION_API_KEY) return res.status(503).json({ error: "IA no configurada" });
    if (!req.file) return res.status(400).json({ error: "Sube una imagen del cartel" });
    const webp = await toWebp(req.file.buffer, { size: 1600, quality: 85 });
    const result = await analyzePoster(webp);
    res.json(result);
  } catch (err) {
    console.error("ocr-poster:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
