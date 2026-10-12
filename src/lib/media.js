import { supabase } from "./supabase";

const BASE = import.meta.env.VITE_MEDIA_API || "/api/media";

async function token() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

export async function uploadImage(file, folder = "general") {
  const t = await token();
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  const res = await fetch(`${BASE}/upload`, {
    method: "POST",
    headers: t ? { Authorization: `Bearer ${t}` } : {},
    body: fd,
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al subir la imagen");
  }
  return res.json();
}

export async function uploadEventImage(file, eventId) {
  const t = await token();
  const fd = new FormData();
  fd.append("file", file);
  fd.append("eventId", eventId);
  const res = await fetch(`${BASE}/upload-event`, {
    method: "POST",
    headers: t ? { Authorization: `Bearer ${t}` } : {},
    body: fd,
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al subir la imagen");
  }
  return res.json();
}

export async function sendNotice(subject, message) {
  const t = await token();
  const res = await fetch(`${BASE}/notify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
    },
    body: JSON.stringify({ subject, message }),
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al enviar el aviso");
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
