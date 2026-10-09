#!/usr/bin/env node
// ============================================================
// Smoke test de APIs: Supabase (RLS pública), servicio de medios
// (R2), y asistente IA (n8n + respaldo Python).
//
//   node scripts/smoke.mjs            (todo)
//   node scripts/smoke.mjs --no-ai    (sin IA)
//
// Servicios locales no alcanzables => SKIP (no falla el CI).
// ============================================================
const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || "https://uqwsknfgbpfzfahpgngh.supabase.co";
const SUPABASE_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  "sb_publishable_cmq-XrFb2U-xEeAuskY_YA_i_MFQanX";
const MEDIA_URL = process.env.MEDIA_URL || "http://127.0.0.1:8100";
const N8N_URL = "http://localhost:5678/webhook/villa-chat";
const CHAT_URL = "http://localhost:8099/";

const skipAi = process.argv.includes("--no-ai");
const results = [];

async function check(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, status: "PASS", detail: detail ?? "" });
  } catch (e) {
    if (e && e.network) results.push({ name, status: "SKIP", detail: "servicio no disponible" });
    else results.push({ name, status: "FAIL", detail: e.message });
  }
}

function networkError() {
  const e = new Error("network");
  e.network = true;
  return e;
}

async function fetchJson(url, opts) {
  let res;
  try {
    res = await fetch(url, opts);
  } catch {
    throw networkError();
  }
  return res;
}

async function restCount(table) {
  const res = await fetchJson(`${SUPABASE_URL}/rest/v1/${table}?select=*`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
  });
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("respuesta no es un array");
  return `${data.length} filas`;
}

async function main() {
  // 1) Contenido público en Supabase
  for (const t of [
    "site_places",
    "site_info",
    "site_activities",
    "site_festivities",
    "site_videos",
    "site_gallery",
    "activities",
  ]) {
    await check(`supabase:${t}`, () => restCount(t));
  }

  // 2) Servicio de medios (R2)
  await check("media:health", async () => {
    const res = await fetchJson(`${MEDIA_URL}/health`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    return `bucket=${d.bucket}`;
  });

  // 3) Asistente IA
  if (!skipAi) {
    await check("ia:n8n", async () => {
      const res = await fetchJson(N8N_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pregunta: "¿Qué se puede ver en Ciria?" }),
      });
      const d = await res.json().catch(() => ({}));
      if (!d.respuesta) throw new Error("sin campo 'respuesta'");
      return d.respuesta.slice(0, 60);
    });

    await check("ia:fallback", async () => {
      const res = await fetchJson(CHAT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pregunta: "¿Qué se puede ver en Ciria?" }),
      });
      const d = await res.json().catch(() => ({}));
      if (!d.respuesta) throw new Error(d.error || "sin campo 'respuesta'");
      return d.respuesta.slice(0, 60);
    });
  }

  // Informe
  console.log("\n===== SMOKE TEST — Villa de Ciria =====\n");
  let failed = 0;
  for (const r of results) {
    const icon = r.status === "PASS" ? "✅" : r.status === "SKIP" ? "⚠️ " : "❌";
    console.log(`${icon} ${r.status.padEnd(4)} ${r.name.padEnd(22)} ${r.detail}`);
    if (r.status === "FAIL") failed++;
  }
  console.log(`\n${results.filter((r) => r.status === "FAIL").length} fallos, ${results.filter((r) => r.status === "SKIP").length} omitidos\n`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
