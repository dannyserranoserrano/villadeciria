// WhatsApp (gateway OpenWA autoalojado): webhook, bandeja de fotos/vídeos,
// envío de mensajes, redacción con IA y alta del webhook.
import crypto from "node:crypto";
import { writeFileSync } from "node:fs";
import express from "express";
import sharp from "sharp";
import { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import {
  s3,
  sb,
  requireAdmin,
  rateLimit,
  uploadAttachments,
  EXT_BY_TYPE,
  R2_BUCKET,
  R2_PUBLIC_URL,
  VISION_API_URL,
  VISION_API_KEY,
  VISION_MODEL,
  SITE_URL,
  WHATSAPP_MEDIA_CHAT_IDS,
} from "../core.mjs";
import {
  waStatus,
  waSendGroupText,
  waSendText,
  waSendImage,
  waSendVideo,
  waSendDocument,
  waSendAudio,
  waListGroups,
  waRequest,
  waWebhookSecret,
  waGroupId,
  waSessionId,
} from "../whatsapp.js";
import { youtubeConfigured, uploadToYouTube } from "../youtube.mjs";
import { GROUND_RULE } from "../social-publish.mjs";

const router = express.Router();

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

async function storeOutboundFile(buffer, mimetype, filename) {
  let ext = EXT_BY_TYPE[mimetype];
  if (!ext && String(filename || "").includes(".")) {
    ext = `.${String(filename).split(".").pop()}`;
  }
  ext = String(ext || ".bin").replace(/[^a-z0-9.]/gi, "").slice(0, 12) || ".bin";
  const key = `whatsapp/out/${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimetype || "application/octet-stream",
      CacheControl: "public, max-age=604800",
    }),
  );
  return `${R2_PUBLIC_URL}/${key}`;
}

async function saveOutboundMessage(chatId, body, mediaType, out) {
  await sb("whatsapp_messages", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({
      wa_message_id: out?.messageId || null,
      session_id: waSessionId(),
      chat_id: chatId,
      is_group: true,
      author: "Yo",
      body: body || null,
      media_type: mediaType || null,
      direction: "out",
    }),
  }).catch(() => {});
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
router.post("/wa-webhook", async (req, res) => {
  if (!verifyWaSignature(req)) return res.status(401).json({ error: "Firma no válida" });
  const { event, sessionId, data } = req.body || {};
  res.json({ ok: true });
  if (event !== "message.received" || !data) return;
  // Marca de actividad: permite detectar si el gateway deja de entregar mensajes.
  try {
    writeFileSync(".wa-webhook-state", JSON.stringify({ at: Date.now() }));
  } catch {
    /* ignore */
  }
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
router.get("/wa-status", requireAdmin, async (_req, res) => {
  try {
    res.json(await waStatus());
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Lista de grupos de la cuenta (para localizar el id del grupo del pueblo).
router.get("/wa-groups", requireAdmin, async (_req, res) => {
  try {
    res.json(await waListGroups());
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Últimos mensajes guardados (entrantes y salientes).
router.get("/wa-messages", requireAdmin, async (req, res) => {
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
router.get("/wa-media", requireAdmin, async (req, res) => {
  try {
    const status = ["pending", "approved", "rejected"].includes(req.query.status)
      ? req.query.status
      : "pending";
    const r = await sb(
      `whatsapp_media?status=eq.${status}` +
        `&select=id,chat_id,author,author_name,media_type,mimetype,media_url,caption,status,youtube_id,created_at` +
        `&order=created_at.desc&limit=200`,
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reenvía a uno o varios grupos un mensaje ya guardado (texto y, si se capturó,
// la foto o el vídeo).
router.post("/wa-forward", requireAdmin, rateLimit({ max: 20 }), async (req, res) => {
  try {
    const id = Number(req.body?.id);
    const chatIds = [
      ...new Set(
        (Array.isArray(req.body?.chatIds) ? req.body.chatIds : [])
          .map((c) => String(c || "").trim())
          .filter(Boolean),
      ),
    ];
    if (!id) return res.status(400).json({ error: "Falta el id del mensaje" });
    if (!chatIds.length) return res.status(400).json({ error: "Selecciona al menos un grupo" });

    const r = await sb(`whatsapp_messages?id=eq.${id}&select=*`);
    const [m] = await r.json();
    if (!m) return res.status(404).json({ error: "Mensaje no encontrado" });

    const text = String(m.body || "").trim();
    let media = null;
    if (m.wa_message_id) {
      const mr = await sb(
        `whatsapp_media?wa_message_id=eq.${encodeURIComponent(m.wa_message_id)}` +
          `&select=media_url,media_type,caption&limit=1`,
      );
      const rows = await mr.json();
      media = Array.isArray(rows) ? rows[0] : null;
    }
    if (!text && !media?.media_url) {
      return res.status(400).json({ error: "El mensaje no tiene texto ni archivo guardado que reenviar" });
    }

    const caption = (text || media?.caption || "").slice(0, 1024);
    const sent = [];
    const errors = [];
    for (const chatId of chatIds) {
      try {
        let out = null;
        if (media?.media_url && media.media_type === "image") {
          out = await waSendImage(chatId, media.media_url, caption);
        } else if (media?.media_url && media.media_type === "video") {
          out = await waSendVideo(chatId, media.media_url, caption);
        } else if (text) {
          out = await waSendText(chatId, text.slice(0, 4000));
        } else {
          throw new Error("El archivo de este mensaje no está guardado; no se puede reenviar");
        }
        sent.push(chatId);
        await sb("whatsapp_messages", {
          method: "POST",
          body: JSON.stringify({
            wa_message_id: out?.messageId || null,
            session_id: waSessionId(),
            chat_id: chatId,
            is_group: true,
            author: "Yo",
            body: text || media?.caption || null,
            media_type: media?.media_type || null,
            direction: "out",
          }),
        }).catch(() => {});
      } catch (e) {
        errors.push({ chatId, error: e.message });
      }
    }
    if (!sent.length) return res.status(502).json({ error: errors[0]?.error || "No se pudo reenviar" });
    res.json({ ok: true, sent: sent.length, errors });
  } catch (err) {
    console.error("wa-forward:", err);
    res.status(500).json({ error: err.message });
  }
});

// Borra un mensaje de la lista.
router.post("/wa-message-delete", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = Number(req.body?.id);
    if (!id) return res.status(400).json({ error: "Falta id" });
    await sb(`whatsapp_messages?id=eq.${id}`, { method: "DELETE" });
    res.json({ ok: true });
  } catch (err) {
    console.error("wa-message-delete:", err);
    res.status(500).json({ error: err.message });
  }
});

// Vacía la lista de mensajes guardados.
router.post("/wa-messages-clear", requireAdmin, rateLimit({ max: 5 }), async (req, res) => {
  try {
    await sb("whatsapp_messages?id=gte.0", { method: "DELETE" });
    res.json({ ok: true });
  } catch (err) {
    console.error("wa-messages-clear:", err);
    res.status(500).json({ error: err.message });
  }
});

// Aprueba un medio y lo publica en la galería (categoría + subcategoría).
router.post("/wa-media-approve", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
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
        `📸 ¡Gracias! La foto ya está publicada en la galería de la web: ${SITE_URL}/#galeria`,
      ).catch(() => {});
    }
    res.json({ ok: true, gallery_id: created?.id || null });
  } catch (err) {
    console.error("wa-media-approve:", err);
    res.status(500).json({ error: err.message });
  }
});

// Rechaza un medio (no se publica).
router.post("/wa-media-reject", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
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
router.post("/wa-media-delete", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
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
router.post("/wa-media-youtube", requireAdmin, rateLimit({ max: 10 }), async (req, res) => {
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
router.post("/wa-send", requireAdmin, rateLimit({ max: 10 }), async (req, res) => {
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

// Envía uno o varios archivos (imagen, vídeo, audio o documento) a un grupo.
router.post("/wa-send-file", requireAdmin, rateLimit({ max: 10 }), uploadAttachments.array("files", 5), async (req, res) => {
  try {
    const chatId = req.body?.chatId ? String(req.body.chatId) : waGroupId() || null;
    if (!chatId) return res.status(400).json({ error: "Falta el grupo de destino" });
    const text = String(req.body?.text || "").trim().slice(0, 4000);
    const files = Array.isArray(req.files) ? req.files : [];
    if (!files.length) return res.status(400).json({ error: "Adjunta al menos un archivo" });

    if (text) {
      const out = await waSendText(chatId, text);
      await saveOutboundMessage(chatId, text, null, out);
    }

    const sent = [];
    const errors = [];
    for (const f of files) {
      try {
        const url = await storeOutboundFile(f.buffer, f.mimetype, f.originalname);
        let out = null;
        let mediaType = "document";
        if (/^image\//.test(f.mimetype)) {
          out = await waSendImage(chatId, url);
          mediaType = "image";
        } else if (/^video\//.test(f.mimetype)) {
          out = await waSendVideo(chatId, url);
          mediaType = "video";
        } else if (/^audio\//.test(f.mimetype)) {
          out = await waSendAudio(chatId, url, f.mimetype);
          mediaType = "audio";
        } else {
          out = await waSendDocument(chatId, url, f.originalname, f.mimetype);
        }
        sent.push({ name: f.originalname, type: mediaType });
        await saveOutboundMessage(chatId, f.originalname, mediaType, out);
      } catch (e) {
        errors.push({ name: f.originalname, error: e.message });
      }
    }
    if (!sent.length) return res.status(502).json({ error: errors[0]?.error || "No se pudo enviar el archivo" });
    res.json({ ok: true, sent: sent.length, files: sent, errors });
  } catch (err) {
    console.error("wa-send-file:", err);
    res.status(502).json({ error: err.message });
  }
});

// Redacta un mensaje para el grupo con IA a partir de unos puntos.
router.post("/wa-compose", requireAdmin, rateLimit({ max: 20 }), async (req, res) => {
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
              "longitud moderada (2 a 6 líneas)." + GROUND_RULE,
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
router.post("/wa-setup", requireAdmin, async (_req, res) => {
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

export default router;
