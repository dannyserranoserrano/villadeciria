// ============================================================
// Informe de métricas de redes (Facebook + Instagram).
// Usa el token de la Página (sin caducidad). Best-effort: si una métrica
// falla, se omite sin romper el informe.
// ============================================================
import { PUBLIC_URL } from "./site.mjs";

const GRAPH = "https://graph.facebook.com/v21.0";
const { FB_PAGE_ID, FB_PAGE_TOKEN, IG_USER_ID } = process.env;

export const socialReportConfigured = Boolean(FB_PAGE_TOKEN && (FB_PAGE_ID || IG_USER_ID));

async function g(path) {
  const sep = path.includes("?") ? "&" : "?";
  const r = await fetch(`${GRAPH}/${path}${sep}access_token=${FB_PAGE_TOKEN}`);
  return r.json();
}

export async function buildSocialReport() {
  const report = { generatedAt: new Date().toISOString(), facebook: null, instagram: null };

  if (FB_PAGE_ID && FB_PAGE_TOKEN) {
    const fb = {};
    try {
      const page = await g(`${FB_PAGE_ID}?fields=name,followers_count,fan_count`);
      fb.name = page.name || "Página";
      fb.followers = page.followers_count ?? page.fan_count ?? 0;
      try {
        const mv = await g(`${FB_PAGE_ID}/insights?metric=page_media_view&period=day`);
        const v = mv.data?.[0]?.values || [];
        fb.mediaViews = v.length ? v[v.length - 1].value : null;
      } catch {
        fb.mediaViews = null;
      }
      const posts = await g(
        `${FB_PAGE_ID}/posts?fields=message,created_time,permalink_url,` +
          `likes.summary(true),comments.summary(true),shares&limit=5`,
      );
      fb.posts = (posts.data || []).map((p) => ({
        date: p.created_time,
        text: (p.message || "").split("\n")[0].slice(0, 120),
        likes: p.likes?.summary?.total_count || 0,
        comments: p.comments?.summary?.total_count || 0,
        shares: p.shares?.count || 0,
        url: p.permalink_url,
      }));
      report.facebook = fb;
    } catch (e) {
      report.facebook = { error: e.message };
    }
  }

  if (IG_USER_ID && FB_PAGE_TOKEN) {
    const ig = {};
    try {
      const acc = await g(`${IG_USER_ID}?fields=username,followers_count,media_count`);
      ig.username = acc.username;
      ig.followers = acc.followers_count ?? 0;
      ig.media = acc.media_count ?? 0;
      try {
        const reach = await g(`${IG_USER_ID}/insights?metric=reach&period=days_28`);
        const v = reach.data?.[0]?.values || [];
        ig.reach28 = v.length ? v[v.length - 1].value : null;
      } catch {
        ig.reach28 = null;
      }
      const media = await g(
        `${IG_USER_ID}/media?fields=caption,like_count,comments_count,timestamp,permalink&limit=5`,
      );
      ig.posts = (media.data || []).map((m) => ({
        date: m.timestamp,
        text: (m.caption || "").split("\n")[0].slice(0, 120),
        likes: m.like_count || 0,
        comments: m.comments_count || 0,
        url: m.permalink,
      }));
      report.instagram = ig;
    } catch (e) {
      report.instagram = { error: e.message };
    }
  }

  return report;
}

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "";

// Versión HTML (para correo).
export function renderSocialReportHtml(report) {
  const row = (p) =>
    `<tr>
      <td style="padding:6px 8px;border-bottom:1px solid #eee">${fmtDate(p.date)}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee">${p.text || "(sin texto)"}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:center">${p.likes}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:center">${p.comments}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:center">${p.shares ?? "—"}</td>
    </tr>`;

  const section = (title, block) => {
    if (!block || block.error) return `<h2 style="margin:16px 0 6px">${title}</h2><p style="color:#999">No disponible.</p>`;
    return `<h2 style="margin:16px 0 6px">${title}</h2>${block}`;
  };

  let fb = "";
  if (report.facebook && !report.facebook.error) {
    const f = report.facebook;
    fb =
      `<p>Seguidores: <b>${f.followers}</b>${f.mediaViews != null ? ` · Visualizaciones (último día): <b>${f.mediaViews}</b>` : ""}</p>` +
      (f.posts?.length
        ? `<table style="border-collapse:collapse;width:100%;font-size:14px">
             <thead><tr>
               <th style="text-align:left;padding:6px 8px;border-bottom:2px solid #ddd">Fecha</th>
               <th style="text-align:left;padding:6px 8px;border-bottom:2px solid #ddd">Publicación</th>
               <th style="padding:6px 8px;border-bottom:2px solid #ddd">👍</th>
               <th style="padding:6px 8px;border-bottom:2px solid #ddd">💬</th>
               <th style="padding:6px 8px;border-bottom:2px solid #ddd">↗️</th>
             </tr></thead><tbody>${f.posts.map(row).join("")}</tbody></table>`
        : "<p style='color:#999'>Sin publicaciones recientes.</p>");
  }

  let ig = "";
  if (report.instagram && !report.instagram.error) {
    const i = report.instagram;
    ig =
      `<p>@${i.username || "instagram"} · Seguidores: <b>${i.followers}</b> · Publicaciones: <b>${i.media}</b>` +
      `${i.reach28 != null ? ` · Alcance (28 días): <b>${i.reach28}</b>` : ""}</p>` +
      (i.posts?.length
        ? `<table style="border-collapse:collapse;width:100%;font-size:14px">
             <thead><tr>
               <th style="text-align:left;padding:6px 8px;border-bottom:2px solid #ddd">Fecha</th>
               <th style="text-align:left;padding:6px 8px;border-bottom:2px solid #ddd">Publicación</th>
               <th style="padding:6px 8px;border-bottom:2px solid #ddd">❤️</th>
               <th style="padding:6px 8px;border-bottom:2px solid #ddd">💬</th>
             </tr></thead><tbody>${i.posts.map(row).join("")}</tbody></table>`
        : "<p style='color:#999'>Sin publicaciones recientes.</p>");
  }

  return `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
    <h1 style="margin:0 0 4px;font-size:20px">Informe de redes — Villa de Ciria</h1>
    <p style="color:#888;font-size:12px;margin:0 0 8px">Generado el ${new Date(report.generatedAt).toLocaleString("es-ES")}</p>
    ${section("Facebook", fb)}
    ${section("Instagram", ig)}
    <p style="color:#888;font-size:12px;margin-top:16px">Métricas vía la API de Meta.</p>
    <p style="font-size:12px"><a href="${PUBLIC_URL}">${PUBLIC_URL}</a></p>
  </div>`;
}
