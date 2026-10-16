// Genera public/sitemap.xml (páginas públicas + próximos eventos).
// Se ejecuta en `prebuild`. Si no hay credenciales de Supabase, escribe solo
// las páginas base (no falla el build).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { buildSitemapXml } from "../src/lib/sitemap.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function envFromFile() {
  const out = {};
  try {
    for (const line of readFileSync(join(root, ".env"), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !line.trim().startsWith("#")) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* sin .env */
  }
  return out;
}

const env = { ...envFromFile(), ...process.env };
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;

let events = [];
if (url && key) {
  try {
    const from = new Date().toISOString();
    const r = await fetch(
      `${url}/rest/v1/events?select=id&date_activity=gte.${from}&order=date_activity.asc&limit=200`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (r.ok) {
      const data = await r.json();
      if (Array.isArray(data)) events = data;
    }
  } catch {
    /* ignore */
  }
}

writeFileSync(join(root, "public", "sitemap.xml"), buildSitemapXml(undefined, events));
console.log(`sitemap.xml generado (${events.length} eventos)`);
