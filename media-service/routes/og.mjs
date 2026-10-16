// Tarjetas sociales (Open Graph) por evento. Apache reenvía aquí las peticiones
// de /eventos/:id hechas por bots (WhatsApp, Facebook, Telegram…) para que el
// enlace compartido muestre el nombre, la descripción y la imagen del evento.
// A las personas se las redirige a la ficha normal de la SPA.
import express from "express";
import { sb, escapeHtml, SITE_URL } from "../core.mjs";

const router = express.Router();

function ogPage({ title, description, image, url }) {
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const u = escapeHtml(url);
  const img = image ? escapeHtml(image) : "";
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Villa de Ciria">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${u}">
${img ? `<meta property="og:image" content="${img}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
${img ? `<meta name="twitter:image" content="${img}">` : ""}
<link rel="canonical" href="${u}">
<meta http-equiv="refresh" content="0; url=${u}">
</head>
<body>
<p>Redirigiendo a <a href="${u}">${t}</a>…</p>
<script>location.replace(${JSON.stringify(url)});</script>
</body>
</html>`;
}

// Página con Open Graph del evento (o genérica si no existe).
router.get("/og/evento/:id", async (req, res) => {
  const id = Number(req.params.id);
  const url = `${SITE_URL}/eventos/${id}`;
  const fallbackImage = `${SITE_URL}/og-image.png`;
  try {
    const r = await sb(`events?id=eq.${id}&select=name,description,event_images(image)`);
    const [ev] = await r.json();
    if (!ev) {
      return res
        .status(404)
        .type("html")
        .send(
          ogPage({
            title: "Evento no encontrado — Villa de Ciria",
            description: "Este evento ya no está disponible.",
            image: fallbackImage,
            url,
          }),
        );
    }
    const desc = (ev.description || "Evento en Villa de Ciria").slice(0, 200);
    const image = ev.event_images?.[0]?.image || fallbackImage;
    res.type("html").send(ogPage({ title: `${ev.name} — Villa de Ciria`, description: desc, image, url }));
  } catch (e) {
    console.error("og/evento:", e.message);
    res
      .status(500)
      .type("html")
      .send(
        ogPage({
          title: "Villa de Ciria",
          description: "Eventos y actividades del pueblo.",
          image: fallbackImage,
          url,
        }),
      );
  }
});

export default router;
