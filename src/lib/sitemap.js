// Construcción del sitemap (páginas públicas + eventos). Lógica pura para poder
// probarla; el script scripts/gen-sitemap.mjs lo escribe en public/sitemap.xml.
export const SITE = "https://www.villadeciria.com";

export const BASE_URLS = [
  { loc: "/", changefreq: "daily", priority: "1.0" },
  { loc: "/calendario", changefreq: "daily", priority: "0.9" },
  { loc: "/eventos", changefreq: "daily", priority: "0.8" },
  { loc: "/comunidad", changefreq: "weekly", priority: "0.7" },
  { loc: "/vecinos", changefreq: "weekly", priority: "0.6" },
  { loc: "/loteria", changefreq: "weekly", priority: "0.6" },
  { loc: "/ayuda", changefreq: "monthly", priority: "0.5" },
  { loc: "/sugerencias", changefreq: "monthly", priority: "0.5" },
  { loc: "/legal/privacidad", changefreq: "yearly", priority: "0.3" },
  { loc: "/legal/terminos", changefreq: "yearly", priority: "0.3" },
  { loc: "/legal/aviso", changefreq: "yearly", priority: "0.3" },
  { loc: "/legal/loteria", changefreq: "yearly", priority: "0.3" },
];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function buildSitemapXml(baseUrls = BASE_URLS, events = []) {
  const urls = [
    ...baseUrls,
    ...events.map((e) => ({ loc: `/eventos/${e.id}`, changefreq: "weekly", priority: "0.6" })),
  ];
  const body = urls
    .map(
      (u) =>
        `  <url><loc>${SITE}${esc(u.loc)}</loc><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
