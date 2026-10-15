// ============================================================
// Villa de Ciria — servicio de medios (Cloudflare R2)
// Subida autenticada de imágenes (solo administradores).
// Se expone por Apache en /api/media.
// ============================================================
import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import multer from "multer";
import nodemailer from "nodemailer";
import sharp from "sharp";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  waConfigured,
  waStatus,
  waSendGroupText,
  waSendText,
  waListGroups,
  waRequest,
  waWebhookSecret,
  waGroupId,
  waSessionId,
} from "./whatsapp.js";
import { buildSocialReport, renderSocialReportHtml } from "./social-report.mjs";
import { publishToFacebook, publishToInstagram } from "./social-publish.mjs";
import { youtubeConfigured, uploadToYouTube } from "./youtube.mjs";
import { sendTelegram, telegramConfigured } from "./telegram.mjs";

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET = "villadeciria-web",
  R2_PUBLIC_URL,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  SUPABASE_SECRET_KEY,
  MAIL_USER,
  MAIL_PSSWD,
  VISION_API_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  VISION_API_KEY,
  VISION_MODEL = "gemini-flash-lite-latest",
  MEDIA_PORT = "8100",
  SITE_URL = "https://villadeciria.com",
  TURNSTILE_SECRET_KEY,
  N8N_CHAT_URL = "http://127.0.0.1:5678/webhook/villa-chat",
  N8N_CHAT_KEY,
  WHATSAPP_MEDIA_CHAT_IDS = "",
  FB_PAGE_ID,
  FB_PAGE_TOKEN,
  IG_USER_ID,
} = process.env;

if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_PUBLIC_URL) {
  console.error("Faltan variables R2_* en el entorno");
  process.exit(1);
}
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Faltan SUPABASE_URL / SUPABASE_ANON_KEY");
  process.exit(1);
}

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

const JWKS = createRemoteJWKSet(
  new URL(`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`),
);

const mailer =
  MAIL_USER && MAIL_PSSWD
    ? nodemailer.createTransport({
        service: "gmail",
        auth: { user: MAIL_USER, pass: MAIL_PSSWD },
      })
    : null;

// Mención final obligatoria a la web en todos los correos.
const SITE_PUBLIC = "https://www.villadeciria.com";
const emailSite = () =>
  `<p style="font-size:12px;color:#888;margin-top:12px"><a href="${SITE_PUBLIC}">${SITE_PUBLIC}</a></p>`;

// Moderación con IA de visión (Gemini): marca imágenes sensibles para revisión.
// No bloquea la subida (se ejecuta en segundo plano).
async function moderateImage(webpBuffer, imageUrl) {
  if (!VISION_API_KEY) return;
  try {
    const r = await fetch(VISION_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${VISION_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: VISION_MODEL,
        max_tokens: 20,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: "Responde SOLO con una palabra: OK si la imagen es apta para una web de un pueblo, o SENSIBLE si muestra desnudos, violencia explícita o menores en situación de riesgo." },
              { type: "image_url", image_url: { url: `data:image/webp;base64,${webpBuffer.toString("base64")}` } },
            ],
          },
        ],
      }),
    });
    const d = await r.json();
    const txt = String(d.choices?.[0]?.message?.content || "").trim().toUpperCase();
    if (txt.includes("SENSIBLE")) {
      await sb("moderation_flags", { method: "POST", body: JSON.stringify({ image: imageUrl, reason: txt }) });
      if (mailer) {
        await mailer
          .sendMail({
            from: `Villa de Ciria <${MAIL_USER}>`,
            to: MAIL_USER,
            subject: "Imagen marcada por moderación",
            html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6"><p>La imagen <a href="${imageUrl}">${imageUrl}</a> ha sido marcada por moderación automática (<b>${txt}</b>). Revísala en el panel (Reportes).</p>${emailSite()}</div>`,
          })
          .catch(() => {});
      }
      console.log(`moderation: marcada ${imageUrl} (${txt})`);
    }
  } catch (e) {
    console.error("moderation error:", e.message);
  }
}

// Analiza un cartel (imagen) con IA de visión: extrae los actos y propone el aviso.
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
  const notice = noticeRaw.includes(SITE_PUBLIC) ? noticeRaw : `${noticeRaw}\n\n${SITE_PUBLIC}`.trim();
  return { events, notice };
}

async function getSubscriberEmails() {
  const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
  const r = await fetch(
    `${SUPABASE_URL}/rest/v1/newsletter_subscriptions?enabled=eq.true&select=email`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  );
  const rows = await r.json();
  if (!Array.isArray(rows)) return [];
  return [...new Set(rows.map((x) => x.email).filter(Boolean))];
}

// Cliente REST de Supabase con la clave de servicio (evita la RLS para las
// operaciones que hace el propio servidor, p. ej. insertar filas tras subir).
async function sb(path, opts = {}) {
  const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
      ...(opts.headers || {}),
    },
  });
}

async function verifyUser(req, res) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : header;
  if (!token) {
    res.status(401).json({ error: "Falta el token" });
    return null;
  }
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `${SUPABASE_URL}/auth/v1`,
      audience: "authenticated",
    });
    req.userEmail = payload.email || null;
    return payload.sub;
  } catch {
    res.status(401).json({ error: "Token inválido" });
    return null;
  }
}

async function requireAuth(req, res, next) {
  const uid = await verifyUser(req, res);
  if (!uid) return;
  req.userId = uid;
  next();
}

async function requireAdmin(req, res, next) {
  const uid = await verifyUser(req, res);
  if (!uid) return;
  // Con la clave de servicio se evita que la RLS de `profiles` bloquee la
  // lectura del rol (con la clave anónima no hay usuario y devolvía 0 filas).
  const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${uid}&select=role`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  const rows = await r.json();
  // Administrador o propietario (role >= 1).
  if (!Array.isArray(rows) || !(Number(rows[0]?.role) >= 1)) {
    return res.status(403).json({ error: "Se requieren permisos de administrador" });
  }
  req.userId = uid;
  next();
}

async function requireOwner(req, res, next) {
  const uid = await verifyUser(req, res);
  if (!uid) return;
  const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${uid}&select=role`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  const rows = await r.json();
  if (!Array.isArray(rows) || Number(rows[0]?.role) !== 2) {
    return res.status(403).json({ error: "Solo el propietario" });
  }
  req.userId = uid;
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error("Solo se permiten imágenes"));
  },
});

const app = express();
app.use(cors({
  origin: ["https://villadeciria.com", "https://www.villadeciria.com", "http://localhost:3000"],
}));
app.use(express.json({
  limit: "1mb",
  // Guarda el cuerpo en crudo para poder verificar la firma HMAC de OpenWA.
  verify: (req, _res, buf) => { req.rawBody = buf; },
}));

// Rate limiting sencillo en memoria (por usuario o IP)
const buckets = new Map();
function rateLimit({ windowMs = 60000, max = 30 } = {}) {
  return (req, res, next) => {
    const key = req.userId || req.ip;
    const now = Date.now();
    const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) return res.status(429).json({ error: "Demasiadas solicitudes, inténtalo más tarde." });
    arr.push(now);
    buckets.set(key, arr);
    next();
  };
}

app.get("/health", (_req, res) => res.json({ ok: true, bucket: R2_BUCKET }));

// Sirve una imagen de R2 a través del dominio propio (evita depender de r2.dev,
// que puede estar bloqueado en algunas redes). Apache lo expone en /media-img.
app.get("/image/*", async (req, res) => {
  try {
    const key = decodeURIComponent(req.params[0] || "");
    if (!key || key.includes("..")) return res.status(400).json({ error: "Clave no válida" });
    const out = await s3.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    res.setHeader("Content-Type", out.ContentType || "application/octet-stream");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    out.Body.pipe(res);
  } catch {
    res.status(404).json({ error: "No encontrada" });
  }
});

async function storeImage(file, prefix) {
  let buffer;
  let contentType = "image/webp";
  const ext = ".webp";
  try {
    // Reescala imágenes muy grandes (mejoran el peso y la compatibilidad) y
    // convierte a WebP.
    buffer = await sharp(file.buffer)
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    // Verifica que el resultado es un WebP decodificable antes de subirlo.
    const meta = await sharp(buffer).metadata();
    if (meta.format !== "webp") throw new Error("la conversión no produjo un WebP válido");
  } catch (e) {
    console.error("Conversión a WebP fallida:", e.message);
    // No guardamos un archivo que el navegador no podrá mostrar.
    throw new Error("No se pudo procesar la imagen. Prueba con JPG, PNG o WebP.");
  }
  const key = `${prefix}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return { url: `${R2_PUBLIC_URL}/${key}`, key };
}

app.post("/upload", requireAdmin, rateLimit({ max: 40 }), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No se ha enviado ningún archivo" });
    const folder = (req.body.folder || "general").replace(/[^a-zA-Z0-9/_-]/g, "");
    return res.json(await storeImage(req.file, `uploads/${folder}`));
  } catch (err) {
    console.error("upload error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Imágenes de eventos (creador del evento o admin). Guarda la imagen y la fila
// en la base de datos en la misma petición (atómico en servidor): así aparece
// aunque la respuesta se pierda por una red inestable.
app.post("/upload-event", requireAuth, rateLimit({ max: 20 }), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No se ha enviado ningún archivo" });
    const eventId = String(req.body.eventId || "").replace(/[^0-9]/g, "");
    if (!eventId) return res.status(400).json({ error: "Falta eventId" });

    const [evRes, profRes] = await Promise.all([
      sb(`events?id=eq.${eventId}&select=user_create_id`),
      sb(`profiles?id=eq.${req.userId}&select=role`),
    ]);
    const [ev] = await evRes.json();
    const [prof] = await profRes.json();
    if (!ev || (ev.user_create_id !== req.userId && !(Number(prof?.role) >= 1))) {
      return res.status(403).json({ error: "No puedes subir imágenes a este evento" });
    }

    const { url } = await storeImage(req.file, `eventos/${eventId}`);
    const ins = await sb("event_images", {
      method: "POST",
      body: JSON.stringify({ event_id: Number(eventId), image: url, user_id: req.userId }),
    });
    if (!ins.ok) {
      console.error(`upload-event: no se pudo registrar la fila (${ins.status})`, await ins.text());
      return res.status(500).json({ error: "La imagen se guardó pero no se pudo registrar." });
    }
    console.log(`upload-event: evento ${eventId} imagen ${url}`);
    return res.json({ url });
  } catch (err) {
    console.error("upload-event error:", err);
    return res.status(500).json({ error: err.message });
  }
});

app.delete("/object", requireAdmin, async (req, res) => {
  try {
    const { key } = req.body || {};
    if (!key) return res.status(400).json({ error: "Falta 'key'" });
    await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/list", requireAdmin, async (req, res) => {
  try {
    const out = await s3.send(
      new ListObjectsV2Command({ Bucket: R2_BUCKET, Prefix: req.query.prefix || "uploads/", MaxKeys: 200 }),
    );
    const items = (out.Contents || []).map((o) => ({
      key: o.Key,
      size: o.Size,
      url: `${R2_PUBLIC_URL}/${o.Key}`,
    }));
    return res.json({ items });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/notify", requireAdmin, rateLimit({ max: 5 }), async (req, res) => {
  try {
    const { subject, message } = req.body || {};
    if (!subject || !message) return res.status(400).json({ error: "Faltan 'subject' o 'message'" });
    if (!mailer) return res.status(500).json({ error: "Correo no configurado (MAIL_USER/MAIL_PSSWD)" });

    const emails = await getSubscriberEmails();
    let sent = 0;
    for (const to of emails) {
      try {
        await mailer.sendMail({
          from: `Villa de Ciria <${MAIL_USER}>`,
          to,
          subject,
          html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6">${String(message).replace(/\n/g, "<br>")}${emailSite()}</div>`,
        });
        sent++;
      } catch (e) {
        console.error("Error enviando a", to, e.message);
      }
    }
    return res.json({ ok: true, total: emails.length, sent });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Envía un correo de prueba solo a quien lo pide (para comprobar la entrega).
app.post("/notify-test", requireAdmin, rateLimit({ max: 3 }), async (req, res) => {
  try {
    if (!mailer) return res.status(500).json({ error: "Correo no configurado (MAIL_USER/MAIL_PSSWD)" });
    if (!req.userEmail) return res.status(400).json({ error: "No se pudo obtener tu email" });
    await mailer.sendMail({
      from: `Villa de Ciria <${MAIL_USER}>`,
      to: req.userEmail,
      subject: "Prueba de avisos — Villa de Ciria",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6">
        <p>Este es un correo de <b>prueba</b> del sistema de avisos de Villa de Ciria.</p>
        <p>Si lo recibes, el envío de correos funciona correctamente.</p>${emailSite()}
      </div>`,
    });
    return res.json({ ok: true, to: req.userEmail });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Buzón de sugerencias: cualquiera puede escribirnos y el mensaje llega al
// correo del pueblo. Límite por IP y campo trampa para frenar bots.
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Verifica el token de Cloudflare Turnstile (solo si hay clave configurada).
async function verifyTurnstile(token, ip) {
  if (!TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: TURNSTILE_SECRET_KEY, response: token, remoteip: ip }),
    });
    const d = await r.json();
    return Boolean(d.success);
  } catch (e) {
    console.error("turnstile verify:", e.message);
    return false;
  }
}

app.post("/suggest", rateLimit({ windowMs: 3600000, max: 5 }), async (req, res) => {
  try {
    const { name, email, message, website, captchaToken } = req.body || {};
    if (website) return res.json({ ok: true }); // campo trampa: ignorar bots
    if (!(await verifyTurnstile(captchaToken, req.ip))) {
      return res.status(403).json({ error: "Verificación de seguridad fallida. Vuelve a intentarlo." });
    }
    const text = String(message || "").trim().slice(0, 4000);
    if (text.length < 5) return res.status(400).json({ error: "El mensaje es demasiado corto." });
    if (!mailer) return res.status(503).json({ error: "El buzón no está disponible ahora mismo." });
    const from = String(email || "").trim().slice(0, 120);
    const who = String(name || "").trim().slice(0, 80);
    await mailer.sendMail({
      from: `Buzón Villa de Ciria <${MAIL_USER}>`,
      to: MAIL_USER,
      replyTo: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(from) ? from : undefined,
      subject: "Nueva sugerencia desde la web",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
        <p><b>De:</b> ${who ? escapeHtml(who) : "Anónimo"}${from ? ` &lt;${escapeHtml(from)}&gt;` : ""}</p>
        <p style="white-space:pre-wrap">${escapeHtml(text)}</p>${emailSite()}
      </div>`,
    });
    console.log(`suggest: mensaje de ${who || "Anónimo"}${from ? ` <${from}>` : ""}`);
    sendTelegram(
      `💡 <b>Nueva sugerencia</b>\nDe: ${who || "Anónimo"}${from ? ` (${from})` : ""}\n\n${text}`,
    ).catch(() => {});
    return res.json({ ok: true });
  } catch (err) {
    console.error("suggest error:", err);
    return res.status(500).json({ error: "No se pudo enviar la sugerencia." });
  }
});

// Respaldo del chat (n8n) a través del servidor: el webhook de n8n deja de ser
// público y solo se llama desde aquí. Exige sesión válida o captcha.
async function hasValidSession(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : header;
  if (!token) return false;
  try {
    await jwtVerify(token, JWKS, { issuer: `${SUPABASE_URL}/auth/v1`, audience: "authenticated" });
    return true;
  } catch {
    return false;
  }
}

app.post("/chat-n8n", rateLimit({ max: 30 }), async (req, res) => {
  try {
    if (!(await hasValidSession(req)) && !(await verifyTurnstile(req.body?.captchaToken, req.ip))) {
      return res.status(403).json({ error: "Verificación de seguridad requerida." });
    }
    const r = await fetch(N8N_CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(N8N_CHAT_KEY ? { "X-Villa-Chat-Key": N8N_CHAT_KEY } : {}),
      },
      body: JSON.stringify({ pregunta: String(req.body?.pregunta || "").slice(0, 1000) }),
    });
    const data = await r.json().catch(() => ({}));
    return res.json(data);
  } catch (err) {
    console.error("chat-n8n error:", err.message);
    return res.status(502).json({ error: "El respaldo no está disponible." });
  }
});

// Comprueba que el usuario puede gestionar las imágenes de un evento.
async function canManageEvent(eventId, userId) {
  const [evRes, profRes] = await Promise.all([
    sb(`events?id=eq.${eventId}&select=user_create_id`),
    sb(`profiles?id=eq.${userId}&select=role`),
  ]);
  const [ev] = await evRes.json();
  const [prof] = await profRes.json();
  return Boolean(ev) && (ev.user_create_id === userId || Number(prof?.role) >= 1);
}

const EXT_BY_TYPE = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "image/heic": ".heic",
  "image/heif": ".heif",
};

// Devuelve una URL firmada para subir el archivo DIRECTAMENTE a R2 (el
// navegador sube a Cloudflare sin pasar por este servidor; útil si la red de
// casa corta las subidas grandes).
app.post("/sign-upload-event", requireAuth, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const { eventId, contentType } = req.body || {};
    const id = String(eventId || "").replace(/[^0-9]/g, "");
    if (!id) return res.status(400).json({ error: "Falta eventId" });
    if (!(await canManageEvent(id, req.userId))) {
      return res.status(403).json({ error: "No puedes subir imágenes a este evento" });
    }
    const ext = EXT_BY_TYPE[contentType] || ".jpg";
    const key = `eventos/${id}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, ContentType: contentType || "application/octet-stream" }),
      { expiresIn: 300 },
    );
    return res.json({ uploadUrl, key });
  } catch (err) {
    console.error("sign-upload-event error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Tras la subida directa: convierte a WebP, mueve el objeto y crea la fila.
app.post("/register-event-image", requireAuth, rateLimit({ max: 60 }), async (req, res) => {
  const { eventId, key } = req.body || {};
  try {
    const id = String(eventId || "").replace(/[^0-9]/g, "");
    if (!id || !key || !String(key).startsWith(`eventos/${id}/`)) {
      return res.status(400).json({ error: "Datos no válidos" });
    }
    if (!(await canManageEvent(id, req.userId))) {
      return res.status(403).json({ error: "No puedes subir imágenes a este evento" });
    }
    const out = await s3.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    const buf = Buffer.from(await out.Body.transformToByteArray());
    const webp = await sharp(buf)
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    const newKey = `${key.replace(/\.[a-z0-9]+$/i, "")}.webp`;
    await s3.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: newKey,
        Body: webp,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    const url = `${R2_PUBLIC_URL}/${newKey}`;
    const ins = await sb("event_images", {
      method: "POST",
      body: JSON.stringify({ event_id: Number(id), image: url, user_id: req.userId }),
    });
    if (!ins.ok) {
      console.error(`register-event-image: no se pudo registrar (${ins.status})`, await ins.text());
      return res.status(500).json({ error: "No se pudo registrar la imagen" });
    }
    console.log(`register-event-image: evento ${id} imagen ${url}`);
    moderateImage(webp, url).catch(() => {});
    return res.json({ url });
  } catch (err) {
    console.error("register-event-image error:", err);
    // Limpia el original subido para no dejar huérfanos en el bucket.
    if (key && String(key).startsWith("eventos/")) {
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
      } catch {
        /* ignore */
      }
    }
    return res.status(500).json({ error: "No se pudo procesar la imagen." });
  }
});

// Subida directa a R2 de imágenes de galería (admin): URL firmada + registro.
app.post("/sign-upload", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const { folder, contentType } = req.body || {};
    const f = String(folder || "general").replace(/[^a-zA-Z0-9/_-]/g, "");
    const ext = EXT_BY_TYPE[contentType] || ".jpg";
    const key = `uploads/${f}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, ContentType: contentType || "application/octet-stream" }),
      { expiresIn: 300 },
    );
    return res.json({ uploadUrl, key });
  } catch (err) {
    console.error("sign-upload error:", err);
    return res.status(500).json({ error: err.message });
  }
});

app.post("/register-upload", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  const { key } = req.body || {};
  try {
    if (!key || !String(key).startsWith("uploads/")) return res.status(400).json({ error: "Datos no válidos" });
    const out = await s3.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    const buf = Buffer.from(await out.Body.transformToByteArray());
    const webp = await sharp(buf)
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    const newKey = `${key.replace(/\.[a-z0-9]+$/i, "")}.webp`;
    await s3.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: newKey,
        Body: webp,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    const url = `${R2_PUBLIC_URL}/${newKey}`;
    moderateImage(webp, url).catch(() => {});
    return res.json({ url });
  } catch (err) {
    console.error("register-upload error:", err);
    if (key && String(key).startsWith("uploads/")) {
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
      } catch {
        /* ignore */
      }
    }
    return res.status(500).json({ error: "No se pudo procesar la imagen." });
  }
});

// Borra una imagen de evento de R2 (creador del evento o admin). El frontend// la llama al quitar una imagen para no dejar huérfanos en el bucket.
app.post("/delete-event-image", requireAuth, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url) return res.status(400).json({ error: "Falta url" });
    const m = String(url).match(/\/media-img\/(eventos\/(\d+)\/.+)$/);
    if (!m) return res.status(400).json({ error: "URL no válida" });
    const key = m[1];
    const eventId = m[2];

    const [evRes, profRes] = await Promise.all([
      sb(`events?id=eq.${eventId}&select=user_create_id`),
      sb(`profiles?id=eq.${req.userId}&select=role`),
    ]);
    const [ev] = await evRes.json();
    const [prof] = await profRes.json();
    if (!ev || (ev.user_create_id !== req.userId && !(Number(prof?.role) >= 1))) {
      return res.status(403).json({ error: "No puedes borrar esta imagen" });
    }

    await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Elimina la propia cuenta (borra el usuario de auth; el contenido se conserva
// con la referencia a NULL → «Usuario eliminado»).
app.post("/delete-account", requireAuth, rateLimit({ max: 3 }), async (req, res) => {
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${req.userId}`, {
      method: "DELETE",
      headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` },
    });
    if (!r.ok) {
      console.error("delete-account error:", r.status, await r.text());
      return res.status(500).json({ error: "No se pudo eliminar la cuenta." });
    }
    // Correo de despedida (no bloquea).
    if (mailer && req.userEmail) {
      mailer
        .sendMail({
          from: `Villa de Ciria <${MAIL_USER}>`,
          to: req.userEmail,
          subject: "Tu cuenta de Villa de Ciria se ha eliminado",
          html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
            <h2 style="margin:0 0 8px">Hasta pronto</h2>
            <p>Tu cuenta de Villa de Ciria se ha eliminado. Tu contenido se conserva de forma anónima
            («Usuario eliminado»). Si vuelves, serás bienvenido/a.</p>
            <p style="color:#888;font-size:12px">Un saludo, el equipo de Villa de Ciria.</p>${emailSite()}</div>`,
        })
        .catch(() => {});
    }
    console.log(`delete-account: usuario ${req.userId} eliminado`);
    return res.json({ ok: true });
  } catch (err) {
    console.error("delete-account error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Aviso por correo cuando el usuario cambia su contraseña.
app.post("/password-changed", requireAuth, rateLimit({ max: 5 }), async (req, res) => {
  try {
    if (!mailer || !req.userEmail) return res.json({ ok: true, skipped: true });
    await mailer.sendMail({
      from: `Villa de Ciria <${MAIL_USER}>`,
      to: req.userEmail,
      subject: "Tu contraseña ha cambiado — Villa de Ciria",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
        <h2 style="margin:0 0 8px">Contraseña actualizada</h2>
        <p>Tu contraseña de Villa de Ciria se ha cambiado correctamente.</p>
        <p>Si no has sido tú, restablece tu contraseña cuanto antes desde la web.</p>
        <p style="color:#888;font-size:12px">Un saludo, el equipo de Villa de Ciria.</p>${emailSite()}</div>`,
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error("password-changed error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// ============================================================
// Gestión de usuarios (solo propietario)
// ============================================================

// Lista de usuarios con su correo electrónico.
app.get("/admin-users", requireOwner, async (_req, res) => {
  try {
    const [pr, au, ns] = await Promise.all([
      sb("profiles?select=id,name,surname,city,role&order=name"),
      fetch(`${SUPABASE_URL}/auth/v1/admin/users?per_page=1000`, {
        headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` },
      }).then((r) => r.json()),
      sb("newsletter_subscriptions?select=user_id,enabled"),
    ]);
    const profiles = await pr.json();
    const subs = await ns.json();
    const emailById = {};
    for (const u of au?.users || []) emailById[u.id] = u.email;
    const notifById = {};
    for (const s of Array.isArray(subs) ? subs : []) notifById[s.user_id] = s.enabled;
    const users = (Array.isArray(profiles) ? profiles : []).map((p) => ({
      ...p,
      email: emailById[p.id] || null,
      notifications: notifById[p.id] !== false,
    }));
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Edita los datos de un usuario (nombre, apellidos, ciudad, rol).
app.post("/admin-user-update", requireOwner, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = String(req.body?.id || "");
    if (!id) return res.status(400).json({ error: "Falta id" });
    const tr = await sb(`profiles?id=eq.${id}&select=role`);
    const [target] = await tr.json();
    if (!target) return res.status(404).json({ error: "Usuario no encontrado" });
    const fields = {};
    for (const f of ["name", "surname", "city"]) {
      if (typeof req.body[f] === "string") fields[f] = req.body[f].slice(0, 120);
    }
    if (typeof req.body.role === "number") {
      if (Number(target.role) === 2 && req.body.role !== 2) {
        return res.status(400).json({ error: "No se puede cambiar el rol del propietario." });
      }
      fields.role = Math.max(0, Math.min(2, req.body.role));
    }
    if (!Object.keys(fields).length) return res.status(400).json({ error: "Nada que actualizar" });
    await sb(`profiles?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(fields) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Envía al usuario un correo para restablecer su contraseña.
app.post("/admin-user-reset", requireOwner, rateLimit({ max: 10 }), async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim();
    if (!email) return res.status(400).json({ error: "Falta el correo del usuario" });
    if (!mailer) return res.status(503).json({ error: "Correo no configurado" });
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_SECRET_KEY,
        Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ type: "recovery", email, options: { redirectTo: `${SITE_URL}/login` } }),
    });
    const d = await r.json();
    const link = d.action_link || d.properties?.action_link;
    if (d.error || !link) {
      return res.status(400).json({ error: d.error?.message || d.msg || "No se pudo generar el enlace" });
    }
    await mailer.sendMail({
      from: `Villa de Ciria <${MAIL_USER}>`,
      to: email,
      subject: "Restablece tu contraseña — Villa de Ciria",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
        <h2 style="margin:0 0 8px">Restablecer contraseña</h2>
        <p>Pulsa este enlace para crear una contraseña nueva:</p>
        <p><a href="${link}">Restablecer contraseña</a></p>
        <p style="color:#888;font-size:12px">Si no lo has pedido, ignora este correo.</p>${emailSite()}</div>`,
    });
    res.json({ ok: true, to: email });
  } catch (err) {
    console.error("admin-user-reset:", err);
    res.status(500).json({ error: err.message });
  }
});

// Activa/desactiva las notificaciones (email) de un usuario.
app.post("/admin-user-notifications", requireOwner, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = String(req.body?.id || "");
    if (!id) return res.status(400).json({ error: "Falta id" });
    const enabled = req.body?.enabled !== false;
    const body = { enabled, event_notices: enabled, new_activities: enabled, new_gallery: enabled, reminders: enabled };
    const r = await sb(`newsletter_subscriptions?user_id=eq.${id}&select=user_id`);
    const rows = await r.json();
    if (Array.isArray(rows) && rows.length) {
      await sb(`newsletter_subscriptions?user_id=eq.${id}`, { method: "PATCH", body: JSON.stringify(body) });
    } else {
      const au = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${id}`, {
        headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` },
      }).then((x) => x.json());
      if (!au?.email) return res.status(400).json({ error: "El usuario no tiene correo" });
      await sb("newsletter_subscriptions", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: id, email: au.email, ...body }),
      });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// Estado del sistema (panel de salud)
// ============================================================
app.get("/system-status", requireAdmin, async (_req, res) => {
  const up = async (url) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
      return { up: true, status: r.status };
    } catch (e) {
      return { up: false, error: e.message };
    }
  };
  const graphOk = async (url) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
      const d = await r.json();
      return !d.error;
    } catch {
      return false;
    }
  };
  const [chat, n8n, openwa] = await Promise.all([
    up("http://127.0.0.1:8099/"),
    up("http://127.0.0.1:5678/healthz"),
    up("http://127.0.0.1:2785/api/health/ready"),
  ]);

  let whatsapp = { configured: waConfigured };
  try {
    whatsapp = await waStatus();
  } catch (e) {
    whatsapp = { configured: waConfigured, error: e.message };
  }

  const tokens = {};
  if (FB_PAGE_ID && FB_PAGE_TOKEN) {
    tokens.facebook = await graphOk(`https://graph.facebook.com/v21.0/${FB_PAGE_ID}?fields=id&access_token=${FB_PAGE_TOKEN}`);
  }
  if (IG_USER_ID && FB_PAGE_TOKEN) {
    tokens.instagram = await graphOk(`https://graph.facebook.com/v21.0/${IG_USER_ID}?fields=id&access_token=${FB_PAGE_TOKEN}`);
  }
  tokens.youtube = youtubeConfigured;

  let automations = [];
  try {
    const r = await sb("automations?select=key,label,enabled,last_run&order=label");
    automations = await r.json();
  } catch {
    /* ignore */
  }

  res.json({
    services: { media: { up: true }, chat, n8n, openwa },
    whatsapp,
    tokens,
    telegram: telegramConfigured,
    automations: Array.isArray(automations) ? automations : [],
  });
});

// Envía un mensaje de prueba a Telegram (propietario).
app.post("/telegram-test", requireAdmin, rateLimit({ max: 5 }), async (_req, res) => {
  try {
    if (!telegramConfigured) return res.status(503).json({ error: "Telegram no configurado" });
    const ok = await sendTelegram("✅ Prueba de avisos de Villa de Ciria (desde el panel).");
    res.json({ ok });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// OCR de carteles (IA de visión) → actos para el calendario
// ============================================================
app.post("/ocr-poster", requireAdmin, rateLimit({ max: 20 }), upload.single("file"), async (req, res) => {
  try {
    if (!VISION_API_KEY) return res.status(503).json({ error: "IA no configurada" });
    if (!req.file) return res.status(400).json({ error: "Sube una imagen del cartel" });
    const webp = await sharp(req.file.buffer)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
    const result = await analyzePoster(webp);
    res.json(result);
  } catch (err) {
    console.error("ocr-poster:", err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// WhatsApp (gateway OpenWA autoalojado)
// ============================================================

// Verifica la firma HMAC-SHA256 que envía OpenWA (cabecera X-OpenWA-Signature).
function verifyWaSignature(req) {
  const secret = waWebhookSecret();
  if (!secret) return true;
  const sig = req.headers["x-openwa-signature"];
  if (typeof sig !== "string") return false;
  const expected =
    "sha256=" + crypto.createHmac("sha256", secret).update(req.rawBody || Buffer.from("")).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Chats (grupos) de los que se capturan fotos/vídeos para la bandeja.
const WA_MEDIA_CHAT_IDS = String(WHATSAPP_MEDIA_CHAT_IDS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

let _mediaChatCache = { at: 0, ids: [] };
// Lista de chats a capturar: los de entorno + los marcados en Comunidad (receive_media).
async function waMediaChatIds() {
  if (Date.now() - _mediaChatCache.at < 60000) return _mediaChatCache.ids;
  const ids = new Set(WA_MEDIA_CHAT_IDS);
  try {
    const r = await sb("community_links?receive_media=eq.true&select=chat_id");
    const rows = await r.json();
    for (const row of Array.isArray(rows) ? rows : []) if (row.chat_id) ids.add(row.chat_id);
  } catch {
    /* ignore */
  }
  _mediaChatCache = { at: Date.now(), ids: [...ids] };
  return _mediaChatCache.ids;
}

const WA_MEDIA_MAX_BYTES = 30 * 1024 * 1024;

// Descarga el medio de un mensaje desde OpenWA (base64 inline o por el endpoint).
async function downloadWaMedia(chatId, messageId, inline) {
  if (inline) return Buffer.from(inline, "base64");
  const r = await fetch(
    `${process.env.OPENWA_URL}/api/sessions/${process.env.OPENWA_SESSION_ID}/messages/` +
      `${encodeURIComponent(chatId)}/${encodeURIComponent(messageId)}/media`,
    { headers: { "X-API-Key": process.env.OPENWA_API_KEY } },
  );
  if (!r.ok) throw new Error(`descarga ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

// Guarda un medio en R2 (imágenes → WebP; el resto tal cual) → { url, key }.
async function storeWaMedia(buffer, mimetype, kind) {
  let out = buffer;
  let contentType = mimetype || "application/octet-stream";
  let ext = EXT_BY_TYPE[mimetype] || ".bin";
  if (kind === "image" || /^image\//.test(mimetype || "")) {
    try {
      out = await sharp(buffer)
        .rotate()
        .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      contentType = "image/webp";
      ext = ".webp";
    } catch (e) {
      console.error("wa-media webp:", e.message);
    }
  }
  const key = `whatsapp/${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: out,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return { url: `${R2_PUBLIC_URL}/${key}`, key };
}

// Captura una foto/vídeo entrante del grupo y lo deja en la bandeja (pendiente).
async function captureWaMedia(data) {
  const kind = data.type;
  if (data.fromMe || !data.isGroup) return;
  if (!["image", "video", "sticker"].includes(kind)) return;
  const chatId = data.chatId || data.from;
  const allowed = await waMediaChatIds();
  if (allowed.length && !allowed.includes(chatId)) return;
  const media = data.media || {};
  if (media.omitted && (media.sizeBytes || 0) > WA_MEDIA_MAX_BYTES) {
    console.log(`wa-media: omitido por tamaño (${media.sizeBytes} bytes) ${data.id}`);
    return;
  }
  try {
    const buffer = await downloadWaMedia(chatId, data.id, media.data);
    if (buffer.length > WA_MEDIA_MAX_BYTES) {
      console.log("wa-media: demasiado grande, se ignora");
      return;
    }
    const { url, key } = await storeWaMedia(buffer, media.mimetype, kind);
    await sb("whatsapp_media", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({
        wa_message_id: data.id || null,
        chat_id: chatId,
        author: data.author || data.from || null,
        author_name: data.contact?.name || null,
        media_type: kind,
        mimetype: media.mimetype || null,
        r2_key: key,
        media_url: url,
        caption: typeof data.body === "string" ? data.body.slice(0, 1000) : null,
      }),
    });
    console.log(`wa-media: guardado ${data.id} (${kind}) -> ${url}`);
  } catch (e) {
    console.error("wa-media:", e.message);
  }
}

// Recibe eventos del gateway. Responde 2xx enseguida (OpenWA reintenta si no) y
// guarda en segundo plano los mensajes entrantes del grupo.
app.post("/wa-webhook", async (req, res) => {
  if (!verifyWaSignature(req)) return res.status(401).json({ error: "Firma no válida" });
  const { event, sessionId, data } = req.body || {};
  res.json({ ok: true });
  if (event !== "message.received" || !data) return;
  try {
    const mediaType =
      data.type && !["chat", "text", "e2e_notification"].includes(data.type) ? data.type : null;
    await sb("whatsapp_messages", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({
        wa_message_id: data.id || null,
        session_id: sessionId || waSessionId(),
        chat_id: data.chatId || data.from || null,
        is_group: Boolean(data.isGroup),
        author: data.author || data.from || null,
        body: typeof data.body === "string" ? data.body.slice(0, 4000) : null,
        media_type: mediaType,
        direction: data.fromMe ? "out" : "in",
      }),
    });
    await captureWaMedia(data);
  } catch (e) {
    console.error("wa-webhook: no se pudo guardar el mensaje:", e.message);
  }
});

// Estado de la sesión de WhatsApp y grupo configurado.
app.get("/wa-status", requireAdmin, async (_req, res) => {
  try {
    res.json(await waStatus());
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Lista de grupos de la cuenta (para localizar el id del grupo del pueblo).
app.get("/wa-groups", requireAdmin, async (_req, res) => {
  try {
    res.json(await waListGroups());
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Últimos mensajes guardados (entrantes y salientes).
app.get("/wa-messages", requireAdmin, async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const r = await sb(
      `whatsapp_messages?select=id,chat_id,is_group,author,body,media_type,direction,created_at` +
        `&order=created_at.desc&limit=${limit}`,
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bandeja de fotos/vídeos del grupo (para revisar y publicar en la galería).
app.get("/wa-media", requireAdmin, async (req, res) => {
  try {
    const status = ["pending", "approved", "rejected"].includes(req.query.status)
      ? req.query.status
      : "pending";
    const r = await sb(
      `whatsapp_media?status=eq.${status}` +
        `&select=id,author,author_name,media_type,mimetype,media_url,caption,status,youtube_id,created_at` +
        `&order=created_at.desc&limit=200`,
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Aprueba un medio y lo publica en la galería (categoría + subcategoría).
app.post("/wa-media-approve", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const mid = Number(req.body?.id);
    const cat = String(req.body?.category || "").replace(/[^a-zA-Z0-9_-]/g, "");
    const group = req.body?.group_title ? String(req.body.group_title).slice(0, 120) : null;
    if (!mid || !cat) return res.status(400).json({ error: "Faltan datos (id, category)" });
    const r = await sb(`whatsapp_media?id=eq.${mid}&select=id,media_url,media_type,chat_id`);
    const [row] = await r.json();
    if (!row) return res.status(404).json({ error: "No encontrada" });
    if (row.media_type !== "image") {
      return res.status(400).json({ error: "Por ahora solo se publican imágenes en la galería." });
    }
    const posRes = await sb(`site_gallery?select=position&order=position.desc&limit=1`);
    const [last] = await posRes.json();
    const position = (Number(last?.position) || 0) + 1;
    const ins = await sb("site_gallery", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ category: cat, group_title: group, image: row.media_url, position }),
    });
    const [created] = await ins.json();
    await sb(`whatsapp_media?id=eq.${mid}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "approved",
        approved_by: req.userId,
        approved_at: new Date().toISOString(),
        gallery_id: created?.id || null,
      }),
    });
    console.log(`wa-media: aprobada ${mid} → galería ${created?.id}`);
    // Avisa al grupo de donde vino la foto (difusión).
    if (row.chat_id) {
      waSendText(
        row.chat_id,
        "📸 ¡Gracias! La foto ya está publicada en la galería de la web: https://villadeciria.com/#galeria",
      ).catch(() => {});
    }
    res.json({ ok: true, gallery_id: created?.id || null });
  } catch (err) {
    console.error("wa-media-approve:", err);
    res.status(500).json({ error: err.message });
  }
});

// Rechaza un medio (no se publica).
app.post("/wa-media-reject", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const mid = Number(req.body?.id);
    if (!mid) return res.status(400).json({ error: "Falta id" });
    await sb(`whatsapp_media?id=eq.${mid}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "rejected",
        approved_by: req.userId,
        approved_at: new Date().toISOString(),
      }),
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Borra un elemento de la bandeja (objeto en R2 + fila).
app.post("/wa-media-delete", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const mid = Number(req.body?.id);
    if (!mid) return res.status(400).json({ error: "Falta id" });
    const r = await sb(`whatsapp_media?id=eq.${mid}&select=id,r2_key`);
    const [m] = await r.json();
    if (!m) return res.status(404).json({ error: "No encontrada" });
    if (m.r2_key) {
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: m.r2_key }));
      } catch (e) {
        console.error("wa-media-delete R2:", e.message);
      }
    }
    await sb(`whatsapp_media?id=eq.${mid}`, { method: "DELETE" });
    console.log(`wa-media-delete: ${mid} borrado`);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sube un vídeo de la bandeja a YouTube (como borrador/no listado).
app.post("/wa-media-youtube", requireAdmin, rateLimit({ max: 10 }), async (req, res) => {
  try {
    if (!youtubeConfigured) return res.status(503).json({ error: "YouTube no configurado" });
    const mid = Number(req.body?.id);
    if (!mid) return res.status(400).json({ error: "Falta id" });
    const r = await sb(`whatsapp_media?id=eq.${mid}&select=id,media_url,media_type,mimetype,caption,youtube_id`);
    const [m] = await r.json();
    if (!m) return res.status(404).json({ error: "No encontrada" });
    if (m.media_type !== "video") return res.status(400).json({ error: "Solo se suben vídeos" });
    if (m.youtube_id) return res.json({ ok: true, youtube_id: m.youtube_id, url: `https://youtu.be/${m.youtube_id}` });
    const key = String(m.media_url || "").replace(`${R2_PUBLIC_URL}/`, "");
    if (!key) return res.status(400).json({ error: "Sin archivo" });
    const out = await s3.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    const buf = Buffer.from(await out.Body.transformToByteArray());
    const id = await uploadToYouTube(buf, {
      title: (m.caption || "Villa de Ciria").slice(0, 90),
      description: "Vídeo enviado al grupo de Villa de Ciria.",
      privacy: process.env.YOUTUBE_PRIVACY || "unlisted",
      mimeType: m.mimetype || "video/mp4",
    });
    await sb(`whatsapp_media?id=eq.${mid}`, { method: "PATCH", body: JSON.stringify({ youtube_id: id }) });
    console.log(`wa-media-youtube: ${mid} -> ${id}`);
    res.json({ ok: true, youtube_id: id, url: `https://youtu.be/${id}` });
  } catch (err) {
    console.error("wa-media-youtube:", err);
    res.status(500).json({ error: err.message });
  }
});

// Envía un texto a un grupo (el indicado, o el configurado por defecto).
app.post("/wa-send", requireAdmin, rateLimit({ max: 10 }), async (req, res) => {
  try {
    const text = String(req.body?.text || "").trim();
    if (!text) return res.status(400).json({ error: "Falta el texto del mensaje" });
    const chatId = req.body?.chatId ? String(req.body.chatId) : null;
    const out = chatId
      ? await waSendText(chatId, text.slice(0, 4000))
      : await waSendGroupText(text.slice(0, 4000));
    await sb("whatsapp_messages", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({
        wa_message_id: out?.messageId || null,
        session_id: waSessionId(),
        chat_id: chatId || waGroupId(),
        is_group: true,
        author: "Yo",
        body: text.slice(0, 4000),
        direction: "out",
      }),
    }).catch(() => {});
    res.json({ ok: true, ...(out || {}) });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Redacta un mensaje para el grupo con IA a partir de unos puntos.
app.post("/wa-compose", requireAdmin, rateLimit({ max: 20 }), async (req, res) => {
  try {
    if (!VISION_API_KEY) return res.status(503).json({ error: "IA no configurada" });
    const points = String(req.body?.points || "").trim().slice(0, 1500);
    if (!points) return res.status(400).json({ error: "Indica los puntos o referencias" });
    const r = await fetch(VISION_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${VISION_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: VISION_MODEL,
        max_tokens: 500,
        messages: [
          {
            role: "system",
            content:
              "Eres quien gestiona el grupo de WhatsApp de Villa de Ciria (un pueblo de Soria). " +
              "Escribes mensajes claros, cercanos y en español para los vecinos, con emojis moderados. " +
              "Devuelve SOLO el mensaje final, listo para enviar, en texto plano (sin markdown), de " +
              "longitud moderada (2 a 6 líneas).",
          },
          { role: "user", content: `Escribe un mensaje para el grupo con estos puntos:\n${points}` },
        ],
      }),
    });
    const d = await r.json();
    const text = String(d.choices?.[0]?.message?.content || "").trim();
    if (!text) return res.status(502).json({ error: "No se pudo redactar el mensaje" });
    res.json({ text });
  } catch (err) {
    console.error("wa-compose:", err);
    res.status(500).json({ error: err.message });
  }
});

// Registra (o actualiza) el webhook de OpenWA hacia este servicio.
app.post("/wa-setup", requireAdmin, async (_req, res) => {
  try {
    const url = `${SITE_URL}/api/media/wa-webhook`;
    const secret = waWebhookSecret();
    const existing = await waRequest("/webhooks");
    for (const w of Array.isArray(existing) ? existing : []) {
      if (w.url === url) await waRequest(`/webhooks/${w.id}`, { method: "DELETE" });
    }
    const created = await waRequest("/webhooks", {
      method: "POST",
      body: JSON.stringify({ url, events: ["message.received"], ...(secret ? { secret } : {}) }),
    });
    res.json({ ok: true, url, webhook: created });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Genera un texto (caption + hashtags) para redes sociales con el LLM.
app.post("/social-caption", requireAdmin, rateLimit({ max: 20 }), async (req, res) => {
  try {
    if (!VISION_API_KEY) return res.status(503).json({ error: "IA no configurada" });
    const title = String(req.body?.title || "").slice(0, 200);
    const description = String(req.body?.description || "").slice(0, 800);
    const r = await fetch(VISION_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${VISION_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: VISION_MODEL,
        max_tokens: 240,
        messages: [
          {
            role: "system",
            content:
              "Eres el community manager de Villa de Ciria (un pueblo de Soria). Escribes textos " +
              "breves, cercanos y en español para redes sociales (Instagram, Facebook, X). Devuelve " +
              "SOLO el texto final: 1-2 frases con gancho y, en una segunda línea, de 5 a 8 hashtags " +
              "relevantes (incluye #Ciria y #Soria). Sin comillas, sin markdown.",
          },
          { role: "user", content: `Título: ${title}\nDescripción: ${description}\nEscribe el texto para redes.` },
        ],
      }),
    });
    const d = await r.json();
    const caption = String(d.choices?.[0]?.message?.content || "").trim();
    if (!caption) return res.status(502).json({ error: "No se pudo generar el texto" });
    res.json({ caption });
  } catch (err) {
    console.error("social-caption:", err);
    res.status(500).json({ error: err.message });
  }
});

// ---- Calendario de redes (social_posts) ----

// Lista de publicaciones (borradores, programadas, publicadas).
app.get("/social-posts", requireAdmin, async (req, res) => {
  try {
    const status = req.query.status
      ? `&status=eq.${String(req.query.status).replace(/[^a-z]/g, "")}`
      : "";
    const r = await sb(
      `social_posts?select=*${status}&order=scheduled_at.asc.nullslast,created_at.desc&limit=300`,
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crea una publicación (borrador; si lleva fecha, programada).
app.post("/social-posts", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const net = String(req.body?.network || "").replace(/[^a-z]/g, "");
    const text = String(req.body?.body || "").trim().slice(0, 3000);
    if (!net || !text) return res.status(400).json({ error: "Faltan la red o el texto" });
    const scheduled = req.body?.scheduled_at || null;
    const ins = await sb("social_posts", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        network: net,
        body: text,
        image_url: req.body?.image_url || null,
        scheduled_at: scheduled,
        source_type: req.body?.source_type || "manual",
        source_id: req.body?.source_id || null,
        status: scheduled ? "scheduled" : "draft",
        created_by: req.userId,
      }),
    });
    const [created] = await ins.json();
    res.json({ ok: true, post: created });
  } catch (err) {
    console.error("social-posts:", err);
    res.status(500).json({ error: err.message });
  }
});

// Actualiza texto/imagen/fecha/estado de una publicación.
app.post("/social-posts-update", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = Number(req.body?.id);
    if (!id) return res.status(400).json({ error: "Falta id" });
    const fields = {};
    if (typeof req.body.body === "string") fields.body = req.body.body.slice(0, 3000);
    if ("image_url" in req.body) fields.image_url = req.body.image_url || null;
    if ("scheduled_at" in req.body) {
      fields.scheduled_at = req.body.scheduled_at || null;
      fields.status = req.body.scheduled_at ? "scheduled" : "draft";
    }
    if (req.body.status) fields.status = String(req.body.status).replace(/[^a-z]/g, "");
    if (!Object.keys(fields).length) return res.status(400).json({ error: "Nada que actualizar" });
    await sb(`social_posts?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(fields) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Marca una publicación como publicada. Si es de Facebook y hay token de página,
// se publica de verdad en la Página; si no, solo se marca (manual).
app.post("/social-posts-publish", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = Number(req.body?.id);
    if (!id) return res.status(400).json({ error: "Falta id" });
    const r = await sb(`social_posts?id=eq.${id}&select=id,network,body,image_url`);
    const [post] = await r.json();
    if (!post) return res.status(404).json({ error: "No encontrada" });

    let external_id = null;
    let auto = false;
    let publish = null;
    if (post.network === "facebook" && FB_PAGE_ID && FB_PAGE_TOKEN) {
      publish = () => publishToFacebook(post.body, post.image_url);
    } else if (post.network === "instagram" && IG_USER_ID && FB_PAGE_TOKEN) {
      publish = () => publishToInstagram(post.body, post.image_url);
    }
    if (publish) {
      try {
        external_id = await publish();
        auto = true;
      } catch (e) {
        await sb(`social_posts?id=eq.${id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "failed", error: e.message }),
        });
        return res.status(502).json({ error: `${post.network}: ${e.message}` });
      }
    }
    await sb(`social_posts?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "published",
        published_at: new Date().toISOString(),
        external_id,
        error: null,
      }),
    });
    res.json({ ok: true, auto, external_id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/social-posts-delete", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = Number(req.body?.id);
    if (!id) return res.status(400).json({ error: "Falta id" });
    await sb(`social_posts?id=eq.${id}`, { method: "DELETE" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Informe de métricas de Facebook + Instagram.
app.get("/social-report", requireAdmin, async (_req, res) => {
  try {
    res.json(await buildSocialReport());
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Envía el informe por correo al administrador.
app.post("/social-report-send", requireAdmin, rateLimit({ max: 10 }), async (_req, res) => {
  try {
    if (!mailer) return res.status(503).json({ error: "Correo no configurado" });
    const report = await buildSocialReport();
    await mailer.sendMail({
      from: `Villa de Ciria <${MAIL_USER}>`,
      to: MAIL_USER,
      subject: "Informe de redes — Villa de Ciria",
      html: renderSocialReportHtml(report),
    });
    res.json({ ok: true, to: MAIL_USER });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Panel de automatizaciones (ver/activar/cambiar horario).
app.get("/automations", requireAdmin, async (_req, res) => {
  try {
    const r = await sb(
      "automations?select=key,label,description,enabled,hour,day,minutes,kind,channel,target," +
        "content_mode,prompt,text,image_url,schedule,run_at,last_run,config&order=kind.desc,label",
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crea una automatización personalizada.
app.post("/automations-create", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const b = req.body || {};
    const label = String(b.label || "").trim().slice(0, 80);
    const channel = ["whatsapp", "facebook", "instagram", "email"].includes(b.channel) ? b.channel : null;
    const schedule = ["once", "daily", "weekly"].includes(b.schedule) ? b.schedule : "daily";
    if (!label || !channel) return res.status(400).json({ error: "Faltan nombre o canal" });
    const key = "custom_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const row = {
      key,
      kind: "custom",
      label,
      description: "Automatización personalizada",
      channel,
      target: b.target ? String(b.target).slice(0, 200) : null,
      content_mode: b.content_mode === "ai" ? "ai" : "manual",
      prompt: b.prompt ? String(b.prompt).slice(0, 1500) : null,
      text: b.text ? String(b.text).slice(0, 4000) : null,
      image_url: b.image_url ? String(b.image_url).slice(0, 500) : null,
      schedule,
      hour: b.hour === "" || b.hour == null ? null : Math.max(0, Math.min(23, Number(b.hour))),
      day: b.day === "" || b.day == null ? null : Math.max(0, Math.min(6, Number(b.day))),
      run_at: schedule === "once" && b.run_at ? new Date(b.run_at).toISOString() : null,
      enabled: b.enabled !== false,
    };
    const ins = await sb("automations", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(row),
    });
    const [created] = await ins.json();
    res.json({ ok: true, automation: created });
  } catch (err) {
    console.error("automations-create:", err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/automations-update", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const key = String(req.body?.key || "").replace(/[^a-z0-9_]/g, "");
    if (!key) return res.status(400).json({ error: "Falta key" });
    const b = req.body;
    const fields = { updated_at: new Date().toISOString() };
    if ("enabled" in b) fields.enabled = Boolean(b.enabled);
    if ("hour" in b) fields.hour = b.hour === null || b.hour === "" ? null : Math.max(0, Math.min(23, Number(b.hour)));
    if ("day" in b) fields.day = b.day === null || b.day === "" ? null : Math.max(0, Math.min(6, Number(b.day)));
    if ("minutes" in b) fields.minutes = b.minutes === null || b.minutes === "" ? null : Math.max(1, Math.min(1440, Number(b.minutes)));
    if ("label" in b) fields.label = String(b.label || "").slice(0, 80);
    if ("channel" in b && ["whatsapp", "facebook", "instagram", "email"].includes(b.channel)) fields.channel = b.channel;
    if ("target" in b) fields.target = b.target ? String(b.target).slice(0, 200) : null;
    if ("content_mode" in b) fields.content_mode = b.content_mode === "ai" ? "ai" : "manual";
    if ("prompt" in b) fields.prompt = b.prompt ? String(b.prompt).slice(0, 1500) : null;
    if ("text" in b) fields.text = b.text ? String(b.text).slice(0, 4000) : null;
    if ("image_url" in b) fields.image_url = b.image_url ? String(b.image_url).slice(0, 500) : null;
    if ("schedule" in b && ["once", "daily", "weekly"].includes(b.schedule)) fields.schedule = b.schedule;
    if ("run_at" in b) fields.run_at = b.run_at ? new Date(b.run_at).toISOString() : null;
    if ("config" in b) fields.config = b.config || null;
    await sb(`automations?key=eq.${key}`, { method: "PATCH", body: JSON.stringify(fields) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Borra una automatización (personalizada o del sistema).
app.post("/automations-delete", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const key = String(req.body?.key || "").replace(/[^a-z0-9_]/g, "");
    if (!key) return res.status(400).json({ error: "Falta key" });
    await sb(`automations?key=eq.${key}`, { method: "DELETE" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Cartel de la portada (público: el último vigente).
app.get("/poster", async (_req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const r = await sb(
      `posters?or=(until_date.is.null,until_date.gte.${today})&select=id,image,title,until_date&order=created_at.desc&limit=1`,
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) && rows[0] ? rows[0] : null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Publica un cartel en la portada (admin).
app.post("/poster", requireAdmin, rateLimit({ max: 20 }), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Sube una imagen del cartel" });
    const { title, until_date } = req.body || {};
    const { url } = await storeImage(req.file, "posters");
    const ins = await sb("posters", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ image: url, title: title || null, until_date: until_date || null }),
    });
    const [created] = await ins.json();
    res.json({ ok: true, poster: created });
  } catch (err) {
    console.error("poster:", err);
    res.status(500).json({ error: err.message });
  }
});

// Quita un cartel (o todos) de la portada (admin).
app.post("/poster-delete", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.body?.id);
    if (id) await sb(`posters?id=eq.${id}`, { method: "DELETE" });
    else await sb("posters?id=gt.0", { method: "DELETE" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Manejo de errores (p. ej. imágenes demasiado grandes): responde JSON en vez
// de cortar la conexión, que el navegador mostraría como ERR_CONNECTION_RESET.
app.use((err, _req, res, _next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "La imagen es demasiado grande (máx. 25 MB)." });
  }
  if (err) return res.status(400).json({ error: err.message || "Petición no válida" });
  res.status(500).json({ error: "Error interno" });
});

app.listen(MEDIA_PORT, "127.0.0.1", () => {
  console.log(`Media service en http://127.0.0.1:${MEDIA_PORT} (bucket ${R2_BUCKET})`);
});
