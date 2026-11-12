// OCR de carteles con IA de visión → actos para el calendario + aviso.
import express from "express";
import { upload, toWebp, requireAdmin, rateLimit, VISION_API_URL, VISION_API_KEY, VISION_MODEL } from "../core.mjs";
import { PUBLIC_URL } from "../site.mjs";

const router = express.Router();

// Convierte el precio devuelto por la IA a número (0 = gratis, null = sin dato).
function parsePrice(v) {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v).toLowerCase();
  if (/gratis|gratuit|libre|free/.test(s)) return 0;
  const n = Number(s.replace(/[^0-9.,]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

async function analyzePoster(buffer) {
  const year = new Date().getFullYear();
  const prompt =
    "Analiza esta imagen de un cartel de fiestas/eventos del pueblo. Extrae el TÍTULO PRINCIPAL del " +
    "cartel y TODOS los actos con su fecha, hora, lugar y precio (si lo indica), y redacta un aviso para " +
    "el grupo de WhatsApp del pueblo. Devuelve SOLO un JSON válido (sin markdown) con esta forma exacta: " +
    '{"title":"título principal del cartel","events":[{"name":"...","date":"YYYY-MM-DD","time":"HH:MM",' +
    '"place":"...","price":null,"description":"..."}],"notice":"texto del aviso"}. ' +
    `Usa el año ${year} si el cartel no lo indica. El "title" es el título grande del cartel (p. ej. ` +
    '"Halloween 2026"); si no se ve, pon "". El "price" es un número en euros (0 si es gratis, null si no ' +
    'se indica). Si no hay hora pon null; si no hay lugar pon "". El "notice" debe ser cercano y en ' +
    "español, de 2 a 5 líneas, con emojis moderados, resumiendo los actos principales.";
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
  // Normaliza la fecha a YYYY-MM-DD (rellenando ceros) y la hora a HH:MM.
  const normDate = (v) => {
    if (!v) return null;
    const s = String(v).trim();
    // YYYY-MM-DD o YYYY/MM/DD
    let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    // DD/MM/YYYY o DD-MM-YYYY
    m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    return null;
  };
  const normTime = (v) => {
    if (!v) return null;
    const m = String(v).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (m) return `${m[1].padStart(2, "0")}:${m[2]}`;
    return null;
  };
  const events = list
    .map((e) => ({
      name: String(e.name || e.title || "").slice(0, 120),
      date: normDate(e.date),
      time: normTime(e.time),
      place: String(e.place || e.lugar || "").slice(0, 120),
      price: parsePrice(e.price ?? e.precio),
      description: String(e.description || "").slice(0, 500),
    }))
    .filter((e) => e.name);
  const title = String(parsed?.title || "").slice(0, 120);
  const noticeRaw = String(parsed?.notice || "").slice(0, 1500);
  const notice = noticeRaw.includes(PUBLIC_URL) ? noticeRaw : `${noticeRaw}\n\n${PUBLIC_URL}`.trim();
  return { title, events, notice };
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
