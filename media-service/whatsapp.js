// ============================================================
// Cliente del gateway OpenWA (WhatsApp autoalojado).
// https://www.open-wa.org — API REST propia, sesión vinculada por
// pairing code/QR. Se usa para enviar avisos a un grupo y recibir sus
// mensajes (por webhook). Toda la configuración va por entorno.
// ============================================================
import { PUBLIC_URL } from "./site.mjs";

const {
  OPENWA_URL,
  OPENWA_API_KEY,
  OPENWA_SESSION_ID,
  WHATSAPP_GROUP_ID,
} = process.env;

// ¿Está configurado el gateway? (sin estos datos no se intenta nada)
export const waConfigured = Boolean(OPENWA_URL && OPENWA_API_KEY && OPENWA_SESSION_ID);

export const waGroupId = () => WHATSAPP_GROUP_ID || null;
export const waWebhookSecret = () => process.env.WHATSAPP_WEBHOOK_SECRET || "";
export const waSessionId = () => OPENWA_SESSION_ID || null;

// Mención final obligatoria a la web en todos los mensajes.
function withSite(text) {
  const t = String(text || "").trim();
  return t.includes(PUBLIC_URL) ? t : `${t}\n\n${PUBLIC_URL}`;
}

// Petición a la API de OpenWA, relativa a la sesión.
// path "" devuelve la sesión; p. ej. "/messages/send-text".
export async function waRequest(path = "", opts = {}) {
  if (!waConfigured) throw new Error("OpenWA no está configurado (OPENWA_URL/OPENWA_API_KEY/OPENWA_SESSION_ID)");
  const res = await fetch(`${OPENWA_URL}/api/sessions/${OPENWA_SESSION_ID}${path}`, {
    ...opts,
    signal: opts.signal || AbortSignal.timeout(30000),
    headers: {
      "X-API-Key": OPENWA_API_KEY,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const raw = data?.message ?? data?.error ?? data;
    const msg = Array.isArray(raw) ? raw.join(", ") : raw || `OpenWA ${res.status}`;
    throw new Error(String(msg));
  }
  return data;
}

// Estado de la sesión (READY, QR_REQUIRED, etc.) y grupo configurado.
export async function waStatus() {
  if (!waConfigured) return { configured: false };
  const s = await waRequest("");
  return {
    configured: true,
    status: s?.status || null,
    phone: s?.phone || null,
    pushName: s?.pushName || null,
    groupId: waGroupId(),
  };
}

// Lista de grupos de la cuenta (para localizar el id del grupo del pueblo).
// Excluye los grupos "comunidad" (padres): OpenWA acepta el envío pero WhatsApp
// no lo entrega a los miembros; solo son contenedores de subgrupos.
export async function waListGroups() {
  const groups = await waRequest("/groups");
  const list = Array.isArray(groups) ? groups : [];
  const parents = new Set(list.map((g) => g.linkedParentJID).filter(Boolean));
  return list.filter((g) => !parents.has(g.id));
}

// Envía un texto al grupo configurado. Devuelve { messageId, timestamp }.
export async function waSendGroupText(text) {
  const chatId = waGroupId();
  if (!chatId) throw new Error("Falta WHATSAPP_GROUP_ID (id del grupo, termina en @g.us)");
  return waRequest("/messages/send-text", {
    method: "POST",
    body: JSON.stringify({ chatId, text: withSite(text) }),
  });
}

// Envía un texto a un chat concreto (por su id).
export async function waSendText(chatId, text) {
  if (!chatId) throw new Error("Falta el chatId");
  return waRequest("/messages/send-text", {
    method: "POST",
    body: JSON.stringify({ chatId, text: withSite(text) }),
  });
}

// Envía una imagen (por URL) con pie de texto a un chat concreto.
export async function waSendImage(chatId, url, caption = "") {
  if (!chatId) throw new Error("Falta el chatId");
  if (!url) throw new Error("Falta la url de la imagen");
  return waRequest("/messages/send-image", {
    method: "POST",
    body: JSON.stringify({ chatId, url, caption: withSite(caption) }),
  });
}

export async function waSendVideo(chatId, url, caption = "") {
  if (!chatId) throw new Error("Falta el chatId");
  if (!url) throw new Error("Falta la url del vídeo");
  return waRequest("/messages/send-video", {
    method: "POST",
    body: JSON.stringify({ chatId, url, caption: withSite(caption) }),
  });
}

export async function waSendDocument(chatId, url, filename = "archivo", mimetype = "") {
  if (!chatId) throw new Error("Falta el chatId");
  if (!url) throw new Error("Falta la url del archivo");
  return waRequest("/messages/send-document", {
    method: "POST",
    body: JSON.stringify({ chatId, url, filename, mimetype }),
  });
}

export async function waSendAudio(chatId, url, mimetype = "") {
  if (!chatId) throw new Error("Falta el chatId");
  if (!url) throw new Error("Falta la url del audio");
  return waRequest("/messages/send-audio", {
    method: "POST",
    body: JSON.stringify({ chatId, url, mimetype }),
  });
}

// Envía una publicación a un chat: si lleva imagen(es), las adjunta; si falla el
// envío de alguna, manda el texto con la URL para que se pueda ver igual.
export async function waSendPost(chatId, text, imageUrlOrArray) {
  const images = Array.isArray(imageUrlOrArray)
    ? imageUrlOrArray.filter(Boolean)
    : (imageUrlOrArray ? [imageUrlOrArray] : []);
  if (!images.length) return waSendText(chatId, text);
  let last;
  try {
    last = await waSendImage(chatId, images[0], text);
  } catch (e) {
    console.error("wa: no se pudo enviar la imagen, se manda la URL:", e.message);
    last = await waSendText(chatId, `${text}\n\n${images[0]}`);
  }
  for (let i = 1; i < images.length; i++) {
    try {
      await waSendImage(chatId, images[i], "");
    } catch (e) {
      console.error("wa: no se pudo enviar la imagen adicional:", e.message);
      try { await waSendText(chatId, images[i]); } catch { /* ignore */ }
    }
  }
  return last;
}

// Igual que waSendPost pero al grupo configurado por defecto.
export async function waSendPostToGroup(text, imageUrl) {
  const chatId = waGroupId();
  if (!chatId) throw new Error("Falta WHATSAPP_GROUP_ID (id del grupo, termina en @g.us)");
  return waSendPost(chatId, text, imageUrl);
}
