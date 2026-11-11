// ============================================================
// Publicación en redes (Facebook/Instagram) y redacción con IA.
// Compartido por server.js y notify-events.mjs.
// ============================================================
import { PUBLIC_URL } from "./site.mjs";
import { s3, R2_BUCKET, R2_PUBLIC_URL } from "./core.mjs";
import sharp from "sharp";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";

const { FB_PAGE_ID, FB_PAGE_TOKEN, IG_USER_ID, VISION_API_KEY, VISION_MODEL } = process.env;
const VISION_API_URL =
  process.env.VISION_API_URL ||
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GRAPH = "https://graph.facebook.com/v21.0";

// Secciones REALES de la web. La IA no debe inventar otras (p. ej. «actualidad y
// avisos», que no existe). Lista única, usada en los prompts.
const REAL_SECTIONS =
  "Portada, Galería, Mapa, Información, Servicios, Actividades y Eventos, Calendario, " +
  "Comunidad (grupos de WhatsApp), Chat, Encuestas, Vecinos por el mundo, Lotería, Ayuda y Sugerencias";
export const GROUND_RULE =
  ` No inventes secciones, funciones ni servicios que no existan. Si mencionas la web, cita ` +
  `SOLO estas secciones reales: ${REAL_SECTIONS}. La web es https://www.villadeciria.com.`;

export const socialPublishConfigured = Boolean(
  FB_PAGE_TOKEN && (FB_PAGE_ID || IG_USER_ID),
);

// --- Guardia anti-alucinación: solo secciones reales ---
const ALLOWED_SECTIONS = [
  "portada", "destacados", "galería", "galeria", "mapa", "información", "informacion",
  "servicios", "actividades", "eventos", "calendario", "comunidad", "chat", "encuestas",
  "vecinos", "lotería", "loteria", "ayuda", "sugerencias",
];
const FORBIDDEN_HINTS = ["actualidad", "bando", "noticias", "blog", "foro", "clasificados", "anuncios"];
const SECTION_MATCH =
  /(?:secci[oó]n|apartado|pesta[ñn]a|men[úu])\s+(?:de\s+)?[«"]?([a-záéíóúüñ][a-záéíóúüñ\s]{2,25})/gi;

function inventedSections(text) {
  const out = [];
  SECTION_MATCH.lastIndex = 0;
  let m;
  while ((m = SECTION_MATCH.exec(text || ""))) {
    const name = m[1].trim().toLowerCase().replace(/[."»«]/g, "");
    if (!ALLOWED_SECTIONS.some((s) => name.startsWith(s) || s.startsWith(name))) out.push(name);
  }
  return out;
}

// ¿El texto menciona solo secciones reales?
export function isGroundedText(text) {
  const t = String(text || "").toLowerCase();
  if (FORBIDDEN_HINTS.some((w) => t.includes(w))) return false;
  return inventedSections(text).length === 0;
}

// Último recurso si la IA insiste en inventar: texto de plantilla 100% seguro.
function safeFallback(kind) {
  return kind === "social"
    ? "Un rincón de Villa de Ciria (Soria): historia, naturaleza y buena gente.\n\nDescúbrelo en https://www.villadeciria.com\n\n#Ciria #Soria #SoriaRural #PueblosDeEspaña #Naturaleza"
    : "¡Hola, vecinos! Toda la información del pueblo (eventos, galería, comunidad y más) está en https://www.villadeciria.com 🙂";
}

// Mención final obligatoria a la web en todas las publicaciones.
function withSite(text) {
  const t = String(text || "").trim();
  return t.includes(PUBLIC_URL) ? t : `${t}\n\n${PUBLIC_URL}`;
}

// Publica en la Página de Facebook (una o varias fotos; si no hay imagen, texto).
export async function publishToFacebook(message, imageUrlOrArray) {
  const images = Array.isArray(imageUrlOrArray)
    ? imageUrlOrArray.filter(Boolean)
    : (imageUrlOrArray ? [imageUrlOrArray] : []);
  const msg = withSite(message);
  const base = `${GRAPH}/${FB_PAGE_ID}`;
  if (!images.length) {
    const r = await fetch(`${base}/feed`, { method: "POST", body: new URLSearchParams({ message: msg, access_token: FB_PAGE_TOKEN }) });
    const d = await r.json();
    if (d.error) throw new Error(d.error.message || "error de Facebook");
    return d.id || null;
  }
  if (images.length === 1) {
    const r = await fetch(`${base}/photos`, { method: "POST", body: new URLSearchParams({ url: images[0], caption: msg, access_token: FB_PAGE_TOKEN }) });
    const d = await r.json();
    if (d.error) throw new Error(d.error.message || "error de Facebook");
    return d.id || null;
  }
  // Álbum: sube cada foto sin publicar y crea un post con attached_media.
  const photoIds = [];
  for (const url of images) {
    const r = await fetch(`${base}/photos`, { method: "POST", body: new URLSearchParams({ url, published: "false", access_token: FB_PAGE_TOKEN }) });
    const d = await r.json();
    if (d.error) throw new Error(d.error.message || "error subiendo foto a Facebook");
    if (d.id) photoIds.push(d.id);
  }
  if (!photoIds.length) throw new Error("Facebook no devolvió ids de las fotos");
  const params = new URLSearchParams({ message: msg, access_token: FB_PAGE_TOKEN });
  params.append("attached_media", JSON.stringify(photoIds.map((id) => ({ media_fbid: id }))));
  const r = await fetch(`${base}/feed`, { method: "POST", body: params });
  const d = await r.json();
  if (d.error) throw new Error(d.error.message || "error de Facebook");
  return d.id || null;
}

// Instagram solo acepta imágenes con relación de aspecto entre 4:5 (0,8) y 1,91:1.
// Si la imagen está fuera del rango permitido, se recorta al centro y se sube a R2 en WebP.
async function normalizeForInstagram(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const buf = Buffer.from(await res.arrayBuffer());
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height) return url;
    const ratio = meta.width / meta.height;
    const MIN = 0.8;
    const MAX = 1.91;
    // Si el aspect ratio ya es compatible, se reutiliza la imagen original (WebP)
    // sin subir nada nuevo a R2.
    if (ratio >= MIN && ratio <= MAX) return url;

    let pipeline = sharp(buf).rotate();
    if (ratio < MIN) {
      const newHeight = Math.max(1, Math.round(meta.width / MIN));
      const top = Math.max(0, Math.round((meta.height - newHeight) / 2));
      pipeline = pipeline.extract({ left: 0, top, width: meta.width, height: newHeight });
    } else {
      const newWidth = Math.max(1, Math.round(meta.height * MAX));
      const left = Math.max(0, Math.round((meta.width - newWidth) / 2));
      pipeline = pipeline.extract({ left, top: 0, width: newWidth, height: meta.height });
    }
    const out = await pipeline.webp({ quality: 82 }).toBuffer();
    const key = `instagram/${Date.now()}-${randomUUID()}.webp`;
    await s3.send(
      new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, Body: out, ContentType: "image/webp", CacheControl: "public, max-age=86400" }),
    );
    return `${R2_PUBLIC_URL}/${key}`;
  } catch (e) {
    console.error("normalizeForInstagram:", e.message);
    return url;
  }
}

// Publica en Instagram (una imagen o carrusel de varias).
export async function publishToInstagram(caption, imageUrlOrArray) {
  let images = Array.isArray(imageUrlOrArray)
    ? imageUrlOrArray.filter(Boolean)
    : (imageUrlOrArray ? [imageUrlOrArray] : []);
  if (!images.length) throw new Error("Instagram necesita una imagen (no admite solo texto)");
  const base = `${GRAPH}/${IG_USER_ID}`;
  const cap = withSite(caption);

  // Normaliza el aspect ratio de cada imagen antes de publicar.
  const normalized = [];
  for (const u of images) normalized.push(await normalizeForInstagram(u));
  images = normalized;

  const poll = async (id) => {
    for (let i = 0; i < 20; i++) {
      const s = await fetch(`${GRAPH}/${id}?fields=status_code&access_token=${FB_PAGE_TOKEN}`);
      const sd = await s.json();
      if (sd.status_code === "FINISHED") return;
      if (sd.status_code === "ERROR") throw new Error("Instagram: el contenedor falló al procesarse");
      await new Promise((r) => setTimeout(r, 3000));
    }
  };

  if (images.length === 1) {
    const c = await fetch(`${base}/media`, {
      method: "POST",
      body: new URLSearchParams({ image_url: images[0], caption: cap, access_token: FB_PAGE_TOKEN }),
    });
    const cd = await c.json();
    if (cd.error) throw new Error(cd.error.message || "error de Instagram");
    await poll(cd.id);
    const p = await fetch(`${base}/media_publish`, {
      method: "POST",
      body: new URLSearchParams({ creation_id: cd.id, access_token: FB_PAGE_TOKEN }),
    });
    const pd = await p.json();
    if (pd.error) throw new Error(pd.error.message || "error al publicar en Instagram");
    return pd.id || null;
  }

  // Carrusel: crea un contenedor por imagen y luego el contenedor carrusel.
  const childIds = [];
  for (const url of images.slice(0, 10)) {
    const c = await fetch(`${base}/media`, {
      method: "POST",
      body: new URLSearchParams({ image_url: url, is_carousel_item: "true", access_token: FB_PAGE_TOKEN }),
    });
    const cd = await c.json();
    if (cd.error) throw new Error(cd.error.message || "error de Instagram");
    await poll(cd.id);
    childIds.push(cd.id);
  }
  const carousel = await fetch(`${base}/media`, {
    method: "POST",
    body: new URLSearchParams({
      media_type: "CAROUSEL",
      children: childIds.join(","),
      caption: cap,
      access_token: FB_PAGE_TOKEN,
    }),
  });
  const car = await carousel.json();
  if (car.error) throw new Error(car.error.message || "error creando carrusel");
  await poll(car.id);
  const p = await fetch(`${base}/media_publish`, {
    method: "POST",
    body: new URLSearchParams({ creation_id: car.id, access_token: FB_PAGE_TOKEN }),
  });
  const pd = await p.json();
  if (pd.error) throw new Error(pd.error.message || "error al publicar en Instagram");
  return pd.id || null;
}

// Genera un texto (frase + hashtags) para redes con el LLM.
export async function generateSocialCaption(title, description) {
  const caption = await generateText(`Título: ${title}\nDescripción: ${description}\nEscribe el texto para redes.`, "social");
  return withSite(caption);
}

// Genera un texto para redes mirando la imagen (IA de visión).
export async function generateImageCaption(imageUrl) {
  if (!VISION_API_KEY) throw new Error("IA no configurada");
  const img = await fetch(imageUrl);
  if (!img.ok) throw new Error(`no se pudo descargar la imagen (${img.status})`);
  const mime = img.headers.get("content-type") || "image/jpeg";
  const b64 = Buffer.from(await img.arrayBuffer()).toString("base64");
  const base =
    "Mira esta foto del pueblo de Ciria (Soria) y escribe un texto para redes sociales que describa " +
    "brevemente lo que se ve (lugar, paisaje o ambiente) de forma cercana y atractiva. Devuelve SOLO el " +
    "texto: 1-2 frases con gancho y, en una segunda línea, de 5 a 8 hashtags relevantes (incluye #Ciria " +
    "y #Soria, y alguno acorde a lo que se ve). Sin comillas, sin markdown.";
  const attempt = async (prompt) => {
    const r = await fetch(VISION_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${VISION_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: VISION_MODEL,
        max_tokens: 400,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: `data:${mime};base64,${b64}` } },
            ],
          },
        ],
      }),
    });
    const d = await r.json();
    return String(d.choices?.[0]?.message?.content || "").trim();
  };
  let text = await attempt(base + GROUND_RULE);
  if (text && !isGroundedText(text)) {
    text = await attempt(base + GROUND_RULE + " Revisa: NO menciones secciones que no existan.");
  }
  if (!text || !isGroundedText(text)) text = safeFallback("social");
  return withSite(text);
}

// Genera texto con el LLM. kind: "social" (redes) o "message" (aviso/mensaje).
export async function generateText(userPrompt, kind = "message") {
  if (!VISION_API_KEY) throw new Error("IA no configurada");
  const system =
    kind === "social"
      ? "Eres el community manager de Villa de Ciria (un pueblo de Soria). Escribes textos breves, " +
        "cercanos y en español para redes sociales (Instagram, Facebook). Devuelve SOLO el texto final: " +
        "1-2 frases con gancho y, en una segunda línea, de 5 a 8 hashtags relevantes (incluye #Ciria y " +
        "#Soria, y alguno de naturaleza, pueblo, etc.). Sin comillas, sin markdown." + GROUND_RULE
      : "Eres quien gestiona los avisos de Villa de Ciria (un pueblo de Soria). Escribe un mensaje " +
        "claro, cercano y en español para los vecinos, de 2 a 5 líneas, con emojis moderados. " +
        "Devuelve SOLO el texto final, en texto plano (sin markdown)." + GROUND_RULE;
  const call = async (content) => {
    const r = await fetch(VISION_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${VISION_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: VISION_MODEL,
        max_tokens: 400,
        messages: [
          { role: "system", content: system },
          { role: "user", content },
        ],
      }),
    });
    const d = await r.json();
    return String(d.choices?.[0]?.message?.content || "").trim();
  };
  let text = await call(userPrompt);
  if (text && !isGroundedText(text)) {
    text = await call(`${userPrompt}\n\nIMPORTANTE: no menciones secciones que no existan. ${REAL_SECTIONS}`);
  }
  if (!text || !isGroundedText(text)) text = safeFallback(kind);
  return text;
}
