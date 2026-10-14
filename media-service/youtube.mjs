// ============================================================
// Subida de vídeos a YouTube (borrador/no listado para editarlos en Studio).
// Requiere un OAuth de Google: client id + secret + refresh token con el
// permiso https://www.googleapis.com/auth/youtube.upload.
// ============================================================
const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;

export const youtubeConfigured = Boolean(
  GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET && GOOGLE_REFRESH_TOKEN,
);

let _tok = { value: "", at: 0 };

export async function youtubeAccessToken() {
  if (_tok.value && Date.now() < _tok.at - 60000) return _tok.value;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: GOOGLE_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const d = await r.json();
  if (d.error) throw new Error(d.error_description || d.error);
  _tok = { value: d.access_token, at: Date.now() + (d.expires_in || 3600) * 1000 };
  return _tok.value;
}

// Sube un vídeo (resumable en un solo PUT) y devuelve el id del vídeo.
export async function uploadToYouTube(buffer, { title, description = "", privacy = "unlisted", mimeType = "video/mp4" }) {
  const token = await youtubeAccessToken();
  const init = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-Upload-Content-Type": mimeType,
        "X-Upload-Content-Length": String(buffer.length),
      },
      body: JSON.stringify({
        snippet: { title: String(title || "Villa de Ciria").slice(0, 100), description, categoryId: "22" },
        status: { privacyStatus: privacy, selfDeclaredMadeForKids: false },
      }),
    },
  );
  if (!init.ok) throw new Error(`YouTube (inicio) ${init.status}: ${(await init.text()).slice(0, 200)}`);
  const uploadUrl = init.headers.get("location");
  if (!uploadUrl) throw new Error("YouTube: no devolvió la URL de subida");
  const up = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": mimeType, "Content-Length": String(buffer.length) },
    body: buffer,
  });
  const d = await up.json();
  if (d.error) throw new Error(d.error.message || "error de YouTube");
  return d.id;
}
