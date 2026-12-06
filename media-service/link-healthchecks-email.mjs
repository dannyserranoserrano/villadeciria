#!/usr/bin/env node
// Asigna un canal de email existente a la check de healthchecks.io configurada
// en HEALTHCHECK_URL. Requiere HEALTHCHECKS_API_KEY (clave de proyecto read-write).
// La API de healthchecks solo LISTA canales: si no hay ninguno de email, créalo
// en Project Settings → Integrations antes de ejecutar este script.
import "dotenv/config";

const key = process.env.HEALTHCHECKS_API_KEY;
const ping = process.env.HEALTHCHECK_URL;
if (!key || !ping) {
  console.error("Faltan HEALTHCHECKS_API_KEY o HEALTHCHECK_URL en media-service/.env");
  process.exit(1);
}

const uuid = String(ping).trim().replace(/\/$/, "").split("/").pop();
const headers = { "X-Api-Key": key, "Content-Type": "application/json" };
const API = "https://healthchecks.io/api/v3";

const checkRes = await fetch(`${API}/checks/${uuid}`, { headers });
if (!checkRes.ok) {
  console.error(`No se pudo leer la check (${checkRes.status}):`, (await checkRes.text()).slice(0, 300));
  process.exit(1);
}
const check = await checkRes.json();
console.log(`Check: ${check.name} (${check.status})`);

const chRes = await fetch(`${API}/channels/`, { headers });
if (!chRes.ok) {
  console.error(`No se pudieron listar los canales (${chRes.status})`);
  process.exit(1);
}
const channels = (await chRes.json()).channels || [];
const emails = channels.filter((c) => c.kind === "email");
if (!emails.length) {
  console.error("No hay ningún canal de email. Créalo en healthchecks.io → Project Settings → Integrations y vuelve a ejecutar.");
  process.exit(2);
}

const wanted = process.argv[2];
const chosen = wanted ? emails.find((c) => c.name === wanted) : emails[0];
if (!chosen) {
  console.error("No existe un canal de email con ese nombre. Disponibles:", emails.map((c) => c.name).join(", "));
  process.exit(2);
}

const current = String(check.channels || "").split(",").filter(Boolean);
const ids = [...new Set([...current, chosen.id])];
const upRes = await fetch(`${API}/checks/${uuid}`, {
  method: "POST",
  headers,
  body: JSON.stringify({ channels: ids.join(",") }),
});
if (!upRes.ok) {
  console.error(`No se pudo asignar el canal (${upRes.status}):`, (await upRes.text()).slice(0, 300));
  process.exit(1);
}
console.log(`Canal de email asignado: ${chosen.name} (${chosen.id})`);
console.log("Avisos por email activados para esta check.");
