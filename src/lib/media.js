import { supabase } from "./supabase";

const BASE = import.meta.env.VITE_MEDIA_API || "/api/media";

export async function uploadImage(file, folder = "general") {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  const res = await fetch(`${BASE}/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: fd,
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al subir la imagen");
  }
  return res.json();
}

export async function sendNotice(subject, message) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const res = await fetch(`${BASE}/notify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ subject, message }),
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error || "Error al enviar el aviso");
  }
  return res.json();
}
