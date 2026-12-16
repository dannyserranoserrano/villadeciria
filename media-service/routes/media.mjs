// Imágenes y objetos en R2: servir, subir, firmar subidas directas y borrar.
import crypto from "node:crypto";
import express from "express";
import {
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  s3,
  sb,
  storeImage,
  optimizeWebp,
  EXT_BY_TYPE,
  requireAuth,
  requireAdmin,
  rateLimit,
  upload,
  mailer,
  MAIL_USER,
  emailSite,
  R2_BUCKET,
  R2_PUBLIC_URL,
  createClient,
  R2_PUBLIC_DEV_URL,
  VISION_API_URL,
  VISION_API_KEY,
  VISION_MODEL,
} from "../core.mjs";

const router = express.Router();

// Moderación con IA de visión (Gemini): marca imágenes sensibles para revisión.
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

// ¿Puede el usuario gestionar las imágenes de un evento (creador o admin)?
async function canManageEvent(eventId, userId) {
  const [evRes, profRes] = await Promise.all([
    sb(`events?id=eq.${eventId}&select=user_create_id`),
    sb(`profiles?id=eq.${userId}&select=role`),
  ]);
  const [ev] = await evRes.json();
  const [prof] = await profRes.json();
  return Boolean(ev) && (ev.user_create_id === userId || Number(prof?.role) >= 1);
}

// Sirve una imagen de R2 por el dominio propio (Apache lo expone en /media-img).
// Si la API S3 de R2 no es alcanzable (bloqueos de red), usa el bucket público
// r2.dev. Las URLs de la web no cambian y el navegador sigue viendo 'self'.
let lastFallbackLog = 0;
router.get("/image/*", async (req, res) => {
  const key = decodeURIComponent(req.params[0] || "");
  if (!key || key.includes("..")) return res.status(400).json({ error: "Clave no válida" });
  try {
    const out = await s3.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    res.setHeader("Content-Type", out.ContentType || "application/octet-stream");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    return out.Body.pipe(res);
  } catch {
    // R2 API caída o bloqueada: alternativa legítima por el dominio público.
    if (R2_PUBLIC_DEV_URL) {
      try {
        const r = await fetch(`${R2_PUBLIC_DEV_URL.replace(/\/$/, "")}/${key}`, {
          signal: AbortSignal.timeout(20000),
        });
        if (r.ok) {
          // Bufferizar evita 'error' no controlado si el stream se aborta.
          const body = Buffer.from(await r.arrayBuffer());
          if (Date.now() - lastFallbackLog > 3600000) {
            console.warn("R2 API no disponible; sirviendo imágenes desde r2.dev");
            lastFallbackLog = Date.now();
          }
          res.setHeader("Content-Type", r.headers.get("content-type") || "application/octet-stream");
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          return res.send(body);
        }
      } catch (e) {
        console.error("image fallback:", e.message);
      }
    }
    return res.status(404).json({ error: "No encontrada" });
  }
});

router.post("/upload", requireAdmin, rateLimit({ max: 40 }), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No se ha enviado ningún archivo" });
    const folder = (req.body.folder || "general").replace(/[^a-zA-Z0-9/_-]/g, "");
    return res.json(await storeImage(req.file, `uploads/${folder}`));
  } catch (err) {
    console.error("upload error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Imágenes de eventos (creador o admin). Guarda la imagen y la fila a la vez.
router.post("/upload-event", requireAuth, rateLimit({ max: 20 }), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No se ha enviado ningún archivo" });
    const eventId = String(req.body.eventId || "").replace(/[^0-9]/g, "");
    if (!eventId) return res.status(400).json({ error: "Falta eventId" });
    if (!(await canManageEvent(eventId, req.userId))) {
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

// Copia las fotos de un evento a la galería «Eventos realizados» (creador o admin).
router.post("/event-gallery", requireAuth, rateLimit({ max: 10 }), async (req, res) => {
  try {
    const eventId = String(req.body?.eventId || "").replace(/[^0-9]/g, "");
    if (!eventId) return res.status(400).json({ error: "Falta eventId" });
    if (!(await canManageEvent(eventId, req.userId))) {
      return res.status(403).json({ error: "No puedes gestionar las fotos de este evento" });
    }
    const r = await sb("rpc/promote_event_images_to_gallery", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ p_event_id: Number(eventId), p_notify: false }),
    });
    if (!r.ok) {
      console.error(`event-gallery: RPC falló (${r.status})`, await r.text());
      return res.status(500).json({ error: "No se pudieron pasar las fotos a la galería" });
    }
    const added = Number(await r.json()) || 0;
    console.log(`event-gallery: evento ${eventId}, ${added} foto(s) a la galería`);
    return res.json({ ok: true, added });
  } catch (err) {
    console.error("event-gallery error:", err);
    return res.status(500).json({ error: err.message });
  }
});

router.delete("/object", requireAdmin, async (req, res) => {
  try {
    const { key } = req.body || {};
    if (!key) return res.status(400).json({ error: "Falta 'key'" });
    await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/list", requireAdmin, async (req, res) => {
  try {
    const out = await s3.send(
      new ListObjectsV2Command({ Bucket: R2_BUCKET, Prefix: req.query.prefix || "uploads/", MaxKeys: 200 }),
    );
    const items = (out.Contents || []).map((o) => ({ key: o.Key, size: o.Size, url: `${R2_PUBLIC_URL}/${o.Key}` }));
    return res.json({ items });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// URL firmada para subir directamente a R2 (eventos).
router.post("/sign-upload-event", requireAuth, rateLimit({ max: 60 }), async (req, res) => {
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
router.post("/register-event-image", requireAuth, rateLimit({ max: 60 }), async (req, res) => {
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
    const { buffer: webp, isWebp: srcWebp } = await optimizeWebp(buf);
    const newKey = srcWebp ? key : `${key.replace(/\.[a-z0-9]+$/i, "")}.webp`;
    await s3.send(
      new PutObjectCommand({ Bucket: R2_BUCKET, Key: newKey, Body: webp, ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable" }),
    );
    if (!srcWebp) await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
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

// URL firmada para subir directamente a R2 (galería, admin).
router.post("/sign-upload", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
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

router.post("/register-upload", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  const { key } = req.body || {};
  try {
    if (!key || !String(key).startsWith("uploads/")) return res.status(400).json({ error: "Datos no válidos" });
    const out = await s3.send(new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    const buf = Buffer.from(await out.Body.transformToByteArray());
    const { buffer: webp, isWebp: srcWebp } = await optimizeWebp(buf);
    const newKey = srcWebp ? key : `${key.replace(/\.[a-z0-9]+$/i, "")}.webp`;
    await s3.send(
      new PutObjectCommand({ Bucket: R2_BUCKET, Key: newKey, Body: webp, ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable" }),
    );
    if (!srcWebp) await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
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

// Borra una imagen de evento de R2 (creador del evento o admin).
router.post("/delete-event-image", requireAuth, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url) return res.status(400).json({ error: "Falta url" });
    const m = String(url).match(/\/media-img\/(eventos\/(\d+)\/.+)$/);
    if (!m) return res.status(400).json({ error: "URL no válida" });
    const key = m[1];
    const eventId = m[2];
    if (!(await canManageEvent(eventId, req.userId))) {
      return res.status(403).json({ error: "No puedes borrar esta imagen" });
    }
    await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin: añade el cuerpo de un mensaje WhatsApp como nuevo home_tip (consejo de portada).
// Cuerpo esperado: { text: "mensaje", groupId?: string }.
// Solo admin puede usar esto para reflejar sugerencias relevantes en la portada.
router.post("/wa-suggestion", requireAdmin, async (req, res) => {
  try {
    const { text } = req.body || {};
    if (!text || text.trim().length < 3) return res.status(400).json({ error: "Texto demasiado corto." });
    const supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
    const { error } = await supa.from("home_tips").insert({ text: text.trim(), icon: "ri-lightbulb-line", position: 999, active: true });
    if (error) return res.status(500).json({ error: error.message });
    // También avisar por Telegram al admin
    const { sendTelegram } = await import("./notify-events.mjs");
    sendTelegram(`💡 <b>Nueva sugerencia WhatsApp</b>\n${text.slice(0, 500)}`).catch(() => {});
    return res.json({ ok: true, text: text.trim() });
  } catch (e) {
    console.error("wa-suggestion error:", e.message);
    return res.status(500).json({ error: e.message });
  }
});

export default router;
