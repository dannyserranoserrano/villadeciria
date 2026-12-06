import { supabase } from "./supabase";

const BASE = import.meta.env.VITE_MEDIA_API || "/api/media";

async function token() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

// Sube una imagen de galería DIRECTAMENTE a R2 (URL firmada) y la convierte a
// WebP en el servidor. Devuelve { url }.
export async function uploadImageDirect(file, folder = "general") {
  const t = await token();
  const signRes = await fetch(`${BASE}/sign-upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: JSON.stringify({ folder, contentType: file.type || "image/jpeg" }),
  });
  if (!signRes.ok) {
    const msg = await signRes.json().catch(() => ({}));
    throw new Error(msg.error || "Error al preparar la subida");
  }
  const { uploadUrl, key } = await signRes.json();
  const put = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  if (!put.ok) throw new Error("Error al subir la imagen a Cloudflare");
  const regRes = await fetch(`${BASE}/register-upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: JSON.stringify({ key }),
  });
  if (!regRes.ok) {
    const msg = await regRes.json().catch(() => ({}));
    throw new Error(msg.error || "Error al procesar la imagen");
  }
  return regRes.json();
}

// Sube la imagen DIRECTAMENTE a R2 (Cloudflare) y luego pide al servidor que la
// convierta a WebP y registre la fila. Evita pasar el archivo por el servidor.
export async function uploadEventImageDirect(file, eventId) {
  const t = await token();
  const signRes = await fetch(`${BASE}/sign-upload-event`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: JSON.stringify({ eventId, contentType: file.type || "image/jpeg" }),
  });
  if (!signRes.ok) {
    const msg = await signRes.json().catch(() => ({}));
    throw new Error(msg.error || "Error al preparar la subida");
  }
  const { uploadUrl, key } = await signRes.json();

  const put = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  if (!put.ok) throw new Error("Error al subir la imagen a Cloudflare");

  const regRes = await fetch(`${BASE}/register-event-image`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: JSON.stringify({ eventId, key }),
  });
  if (!regRes.ok) {
    const msg = await regRes.json().catch(() => ({}));
    throw new Error(msg.error || "Error al registrar la imagen");
  }
  return regRes.json();
}

// Copia las fotos del evento a la galería «Eventos realizados» (sin quitarlas
// del evento). Devuelve { added } con cuántas se añadieron.
export const promoteEventImages = (eventId) =>
  waFetch("/event-gallery", { method: "POST", body: JSON.stringify({ eventId }) });

export async function sendNotice(subject, message, files = []) {
  const t = await token();
  const headers = t ? { Authorization: `Bearer ${t}` } : {};
  let body;
  if (files.length) {
    body = new FormData();
    body.append("subject", subject);
    body.append("message", message);
    for (const file of files) body.append("files", file);
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify({ subject, message });
  }
  const res = await fetch(`${BASE}/notify`, { method: "POST", headers, body });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al enviar el aviso");
  }
  return res.json();
}

// Envía una sugerencia al buzón del pueblo (público; llega al correo).
export async function sendSuggestion({ name = "", email = "", message, website = "", captchaToken = "" } = {}) {
  const res = await fetch(`${BASE}/suggest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, message, website, captchaToken }),
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "No se pudo enviar la sugerencia");
  }
  return res.json();
}

export async function sendTestNotice() {
  const t = await token();
  const res = await fetch(`${BASE}/notify-test`, {
    method: "POST",
    headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}) },
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al enviar la prueba");
  }
  return res.json();
}

// Borra de R2 una imagen de evento (además de la fila en la BD).
export async function deleteEventImageObject(url) {
  const t = await token();
  const res = await fetch(`${BASE}/delete-event-image`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
    },
    body: JSON.stringify({ url }),
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al borrar la imagen del servidor");
  }
  return res.json();
}

// Borra la propia cuenta (el contenido se conserva como «Usuario eliminado»).
export async function deleteAccount() {
  const t = await token();
  const res = await fetch(`${BASE}/delete-account`, {
    method: "POST",
    headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}) },
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al eliminar la cuenta");
  }
  return res.json();
}

// Avisa por correo de que la contraseña ha cambiado (tras cambiarla).
export async function notifyPasswordChanged() {
  const t = await token();
  const res = await fetch(`${BASE}/password-changed`, {
    method: "POST",
    headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}) },
  });
  if (!res.ok) return { ok: false };
  return res.json();
}

// Gestión de usuarios (solo propietario).
export const adminListUsers = () => waFetch("/admin-users");
export const adminUpdateUser = (data) =>
  waFetch("/admin-user-update", { method: "POST", body: JSON.stringify(data) });
export const adminResetUserPassword = (email) =>
  waFetch("/admin-user-reset", { method: "POST", body: JSON.stringify({ email }) });
export const adminSetUserNotifications = (id, enabled) =>
  waFetch("/admin-user-notifications", { method: "POST", body: JSON.stringify({ id, enabled }) });

// Analiza un cartel con IA (OCR) y devuelve los actos detectados.
export async function analyzePoster(file) {
  const t = await token();
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`${BASE}/ocr-poster`, {
    method: "POST",
    headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: fd,
  });
  if (!res.ok) {
    const m = await res.json().catch(() => ({}));
    throw new Error(m.error || "No se pudo analizar el cartel");
  }
  return res.json();
}

// Estado del sistema (panel de salud).
export const getSystemStatus = () => waFetch("/system-status");
export const telegramTest = () => waFetch("/telegram-test", { method: "POST" });
export const alertTest = () => waFetch("/alert-test", { method: "POST" });
export const reindexAssistant = (append = false) =>
  waFetch(`/reindex-knowledge${append ? "?mode=append" : ""}`, { method: "POST" });
export const getReindexStatus = () => waFetch("/reindex-knowledge/status");

// Cartel de la portada.
export async function getPoster() {
  const res = await fetch(`${BASE}/poster`);
  if (!res.ok) return null;
  return res.json().catch(() => null);
}
export async function uploadPoster(file, title, until_date) {
  const t = await token();
  const fd = new FormData();
  fd.append("file", file);
  if (title) fd.append("title", title);
  if (until_date) fd.append("until_date", until_date);
  const res = await fetch(`${BASE}/poster`, {
    method: "POST",
    headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: fd,
  });
  if (!res.ok) {
    const m = await res.json().catch(() => ({}));
    throw new Error(m.error || "No se pudo publicar el cartel");
  }
  return res.json();
}
export const deletePoster = (id) => waFetch("/poster-delete", { method: "POST", body: JSON.stringify({ id }) });

function keyFromUrl(url) {
  const m = String(url || "").match(/\/media-img\/(.+)$/) || String(url || "").match(/r2\.dev\/(.+)$/);
  return m ? m[1] : null;
}

// Borra un objeto de R2 a partir de su URL (solo admin).
export async function deleteR2Object(url) {
  const key = keyFromUrl(url);
  if (!key) return { ok: true, skipped: true };
  const t = await token();
  const res = await fetch(`${BASE}/object`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
    },
    body: JSON.stringify({ key }),
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al borrar el objeto de R2");
  }
  return res.json();
}

// ===== WhatsApp (grupo, vía gateway OpenWA) =====

async function waFetch(path, opts = {}) {
  const t = await token();
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
      ...(opts.headers || {}),
    },
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error de WhatsApp");
  }
  return res.json();
}

export const getWhatsappStatus = () => waFetch("/wa-status");
export const getWhatsappGroups = () => waFetch("/wa-groups");
export const getWhatsappMessages = (limit = 50) => waFetch(`/wa-messages?limit=${limit}`);
export const setupWhatsappWebhook = () => waFetch("/wa-setup", { method: "POST" });
export const sendWhatsappMessage = (text, chatId) =>
  waFetch("/wa-send", { method: "POST", body: JSON.stringify({ text, chatId }) });

export async function sendWhatsappFiles(text, chatId, files) {
  const t = await token();
  const body = new FormData();
  body.append("text", text || "");
  if (chatId) body.append("chatId", chatId);
  for (const file of files) body.append("files", file);
  const res = await fetch(`${BASE}/wa-send-file`, {
    method: "POST",
    headers: t ? { Authorization: `Bearer ${t}` } : {},
    body,
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al enviar los archivos");
  }
  return res.json();
}
export const composeWhatsappMessage = (points) =>
  waFetch("/wa-compose", { method: "POST", body: JSON.stringify({ points }) });
export const forwardWhatsappMessage = (id, chatIds) =>
  waFetch("/wa-forward", { method: "POST", body: JSON.stringify({ id, chatIds }) });
export const deleteWhatsappMessage = (id) =>
  waFetch("/wa-message-delete", { method: "POST", body: JSON.stringify({ id }) });
export const clearWhatsappMessages = () => waFetch("/wa-messages-clear", { method: "POST" });

// Bandeja de fotos/vídeos enviados al grupo.
export const getWhatsappMedia = (status = "pending") => waFetch(`/wa-media?status=${status}`);
export const approveWhatsappMedia = (id, category, group_title) =>
  waFetch("/wa-media-approve", { method: "POST", body: JSON.stringify({ id, category, group_title }) });
export const rejectWhatsappMedia = (id) =>
  waFetch("/wa-media-reject", { method: "POST", body: JSON.stringify({ id }) });
export const uploadWhatsappMediaToYouTube = (id) =>
  waFetch("/wa-media-youtube", { method: "POST", body: JSON.stringify({ id }) });
export const deleteWhatsappMedia = (id) =>
  waFetch("/wa-media-delete", { method: "POST", body: JSON.stringify({ id }) });

// Genera un texto para redes sociales (redactor con IA).
export const generateSocialCaption = (title, description) =>
  waFetch("/social-caption", { method: "POST", body: JSON.stringify({ title, description }) });

// Calendario de redes (social_posts).
export const getSocialPosts = (status = "") =>
  waFetch(`/social-posts${status ? `?status=${status}` : ""}`);
export const createSocialPost = (data) =>
  waFetch("/social-posts", { method: "POST", body: JSON.stringify(data) });
export const updateSocialPost = (data) =>
  waFetch("/social-posts-update", { method: "POST", body: JSON.stringify(data) });
export const publishSocialPost = (id) =>
  waFetch("/social-posts-publish", { method: "POST", body: JSON.stringify({ id }) });
export const deleteSocialPost = (id) =>
  waFetch("/social-posts-delete", { method: "POST", body: JSON.stringify({ id }) });

// Informe de métricas de redes.
export const getSocialReport = () => waFetch("/social-report");
export const sendSocialReport = () => waFetch("/social-report-send", { method: "POST" });

// Automatizaciones.
export const getAutomations = () => waFetch("/automations");
export const updateAutomation = (data) =>
  waFetch("/automations-update", { method: "POST", body: JSON.stringify(data) });
export const createAutomation = (data) =>
  waFetch("/automations-create", { method: "POST", body: JSON.stringify(data) });
export const deleteAutomation = (key) =>
  waFetch("/automations-delete", { method: "POST", body: JSON.stringify({ key }) });
export const runAutomation = (key, context = null) =>
  waFetch("/automations-run", { method: "POST", body: JSON.stringify({ key, context }) });
export const getAutomationRuns = (key) =>
  waFetch(`/automations-runs?limit=20${key ? `&key=${key}` : ""}`);
