#!/usr/bin/env node
// ============================================================
// Pruebas de funcionamiento end-to-end de Villa de Ciria.
//
// Crea perfiles de prueba (usuario/admin/propietario), ejercita los flujos
// principales (actividades, eventos, reservas, lotería, imágenes, encuestas,
// chat, borrado de cuenta) comprobando RLS/privacidad, y al terminar BORRA
// todo lo creado (BD y R2).
//
// Requisitos:
//   - El `media-service` corriendo en http://127.0.0.1:8100 (o QA_MEDIA_URL).
//   - Variables en `.env` (VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY) y en
//     `media-service/.env` (SUPABASE_URL/SUPABASE_ANON_KEY/SUPABASE_SECRET_KEY).
//
// Uso:
//   node scripts/qa-e2e.mjs
//
// ¡OJO! Crea datos reales (temporales) en producción y los borra al final.
// ============================================================
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnv(path) {
  try {
    for (const line of readFileSync(path, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* sin fichero */
  }
}
loadEnv(join(ROOT, ".env"));
loadEnv(join(ROOT, "media-service", ".env"));

const SB = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const AK = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const SK = process.env.SUPABASE_SECRET_KEY;
const MEDIA = process.env.QA_MEDIA_URL || "http://127.0.0.1:8100";

if (!SB || !AK || !SK) {
  console.error("Faltan SUPABASE_URL / ANON_KEY / SECRET_KEY (en .env o media-service/.env).");
  process.exit(1);
}

// PNG 32x32 válido (para no depender de ninguna librería).
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAO0lEQVRIiWOQqzhBU8QwakHFaBCdGE1FcqMZ7cRoUSE3WppWjFY4cqNVZsVoq+LEaMOrYrTpeGJQt64B1Vp4TPMqmgYAAAAASUVORK5CYII=",
  "base64",
);

const R = [];
const rec = (name, ok, detail = "") => {
  R.push({ name, ok, detail });
  console.log(`${ok ? "OK " : "FALLO"} ${name}${detail ? `  (${detail})` : ""}`);
};

const ts = Date.now();
const users = {};
const created = { events: [], offers: [], gallery: [], polls: [], activities: [], chatLogs: [], r2: [] };

async function createUser(label, role) {
  const email = `qa-${label}-${ts}@example.com`;
  const password = "Prueba123456";
  const u = await fetch(`${SB}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: SK, Authorization: `Bearer ${SK}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const uid = (await u.json()).id;
  if (role) {
    await fetch(`${SB}/rest/v1/profiles?id=eq.${uid}`, {
      method: "PATCH",
      headers: { apikey: SK, Authorization: `Bearer ${SK}`, "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
  }
  const t = await fetch(`${SB}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: AK, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const jwt = (await t.json()).access_token;
  users[label] = { uid, email, jwt };
  return users[label];
}

async function rest(path, { method = "GET", jwt, body, prefer } = {}) {
  const headers = { apikey: AK, "Content-Type": "application/json", Authorization: `Bearer ${jwt || AK}` };
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${SB}/rest/v1/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { ok: res.ok, status: res.status, data };
}
async function svc(path, { method = "GET", body, prefer } = {}) {
  const headers = { apikey: SK, "Content-Type": "application/json", Authorization: `Bearer ${SK}` };
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${SB}/rest/v1/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { ok: res.ok, status: res.status, data };
}
async function media(path, { method = "GET", jwt, body } = {}) {
  const h = {};
  if (jwt) h.Authorization = `Bearer ${jwt}`;
  let payload = body;
  if (body) { h["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  const res = await fetch(`${MEDIA}/${path}`, { method, headers: h, body: payload });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { ok: res.ok, status: res.status, data };
}
// ¿Sigue existiendo el objeto en R2? (a través del media-service)
async function r2exists(key) {
  const res = await fetch(`${MEDIA}/image/${key}`);
  return res.status === 200;
}

async function uploadEventImage(jwt, eventId) {
  const sign = await media("sign-upload-event", { method: "POST", jwt, body: { eventId, contentType: "image/png" } });
  if (!sign.ok) return { ok: false, data: sign.data };
  await fetch(sign.data.uploadUrl, { method: "PUT", headers: { "Content-Type": "image/png" }, body: PNG });
  const reg = await media("register-event-image", { method: "POST", jwt, body: { eventId, key: sign.data.key } });
  return { ok: reg.ok, url: reg.data?.url, key: sign.data.key };
}

async function uploadGalleryImage(jwt, folder) {
  const sign = await media("sign-upload", { method: "POST", jwt, body: { folder, contentType: "image/png" } });
  if (!sign.ok) return { ok: false, data: sign.data };
  await fetch(sign.data.uploadUrl, { method: "PUT", headers: { "Content-Type": "image/png" }, body: PNG });
  const reg = await media("register-upload", { method: "POST", jwt, body: { key: sign.data.key } });
  return { ok: reg.ok, url: reg.data?.url, key: sign.data.key };
}

async function main() {
  await createUser("usuario", 0);
  await createUser("usuario2", 0);
  await createUser("admin", 1);
  await createUser("owner", 2);
  rec("Crear 3 perfiles (usuario/admin/propietario) + 1 extra", Boolean(users.usuario?.uid && users.admin?.uid && users.owner?.uid));

  const U = users.usuario, U2 = users.usuario2, A = users.admin;

  const act = await rest("activities", { method: "POST", jwt: A.jwt, body: { name: `QA Actividad ${ts}`, pay: "Gratis" }, prefer: "return=representation" });
  const activityId = act.data?.[0]?.id;
  created.activities.push(activityId);
  rec("Admin crea actividad", act.ok && Boolean(activityId), `id=${activityId}`);

  const ev = await rest("events", {
    method: "POST", jwt: U.jwt,
    body: { name: `QA Evento ${ts}`, description: "prueba", price: 5, date_activity: new Date(Date.now() + 86400000).toISOString(), user_create_id: U.uid, activity_id: activityId },
    prefer: "return=representation",
  });
  const eventId = ev.data?.[0]?.id;
  created.events.push(eventId);
  await rest("reserves", { method: "POST", jwt: U.jwt, body: { event_id: eventId, user_id: U.uid } });
  rec("Usuario crea evento y se inscribe", ev.ok && Boolean(eventId), `id=${eventId}`);

  const r2 = await rest("reserves", { method: "POST", jwt: U2.jwt, body: { event_id: eventId, user_id: U2.uid } });
  rec("Segundo usuario se inscribe", r2.ok);

  const anonProf = await rest("profiles?select=id&limit=1", { jwt: AK });
  rec("RLS: anónimo NO puede leer profiles", anonProf.status === 401 || (Array.isArray(anonProf.data) && anonProf.data.length === 0));

  const off = await rest("lottery_offers", { method: "POST", jwt: U.jwt, body: { user_id: U.uid, title: `QA Lotería ${ts}`, price: 5, active: true }, prefer: "return=representation" });
  const offerId = off.data?.[0]?.id;
  created.offers.push(offerId);
  await rest("lottery_entries", { method: "POST", jwt: U2.jwt, body: { offer_id: offerId, user_id: U2.uid, name: "QA Comprador", quantity: 2, amount: 10, buyer_email: U2.email } });
  rec("Usuario crea oferta y otro se apunta", off.ok && Boolean(offerId), `id=${offerId}`);

  const buyerEntries = await rest(`lottery_entries?offer_id=eq.${offerId}&select=id`, { jwt: U2.jwt });
  const ownerEntries = await rest(`lottery_entries?offer_id=eq.${offerId}&select=id`, { jwt: U.jwt });
  rec("Privacidad lotería (comprador ve lo suyo; organizador todo)",
    buyerEntries.data?.length === 1 && ownerEntries.data?.length === 1);

  const up = await uploadEventImage(U.jwt, eventId);
  if (up.ok) {
    const rows = await rest(`event_images?event_id=eq.${eventId}&select=id,image`, { jwt: U.jwt });
    rec("Subida directa a R2 + conversión WebP + fila en BD", rows.data?.length === 1, `url=${up.url}`);
    const img = rows.data[0];
    const key = img.image.split("/media-img/")[1];
    const del = await media("delete-event-image", { method: "POST", jwt: U.jwt, body: { url: img.image } });
    const stillR2 = await r2exists(key);
    await rest(`event_images?id=eq.${img.id}`, { method: "DELETE", jwt: U.jwt });
    const after = await rest(`event_images?id=eq.${img.id}&select=id`, { jwt: U.jwt });
    rec("Borrar imagen: se elimina de BD y de R2", del.ok && !stillR2 && after.data?.length === 0, `r2=${stillR2}`);
  } else {
    rec("Subida directa a R2", false, JSON.stringify(up.data));
  }

  const delAct = await rest(`activities?id=eq.${activityId}`, { method: "DELETE", jwt: A.jwt });
  rec("No se puede borrar actividad en uso (RESTRICT)", !delAct.ok, `status=${delAct.status}`);

  await uploadEventImage(U.jwt, eventId);
  const imgBefore = await rest(`event_images?event_id=eq.${eventId}&select=id,image`, { jwt: U.jwt });
  const delEv = await rest(`events?id=eq.${eventId}`, { method: "DELETE", jwt: A.jwt });
  const inGallery = await svc(`site_gallery?group_title=eq.${encodeURIComponent("QA Evento " + ts)}&select=id,image`);
  const evImgGone = await svc(`event_images?event_id=eq.${eventId}&select=id`);
  rec("Borrar evento: fotos pasan a la galería y evento desaparece",
    delEv.ok && inGallery.data?.length === (imgBefore.data?.length || 0) && evImgGone.data?.length === 0,
    `galeria=${inGallery.data?.length}`);
  for (const g of inGallery.data || []) {
    created.gallery.push(g.id);
    created.r2.push(g.image.split("/media-img/")[1]);
  }

  const poll = await rest("polls", { method: "POST", jwt: A.jwt, body: { question: `QA Encuesta ${ts}`, options: ["A", "B"], active: true, created_by: A.uid }, prefer: "return=representation" });
  const pollId = poll.data?.[0]?.id;
  created.polls.push(pollId);
  await rest("poll_votes", { method: "POST", jwt: U.jwt, body: { poll_id: pollId, user_id: U.uid, option_index: 0 } });
  const changeVote = await rest("poll_votes?on_conflict=poll_id,user_id", { method: "POST", jwt: U.jwt, body: { poll_id: pollId, user_id: U.uid, option_index: 1 }, prefer: "resolution=merge-duplicates" });
  const voteRow = await rest(`poll_votes?poll_id=eq.${pollId}&user_id=eq.${U.uid}&select=option_index`, { jwt: U.jwt });
  rec("Encuesta: crear, votar y cambiar el voto", poll.ok && changeVote.ok && voteRow.data?.[0]?.option_index === 1, `voto=${voteRow.data?.[0]?.option_index}`);

  await rest("chat_logs", { method: "POST", jwt: AK, body: { question: `QA pregunta ${ts}` } });
  const logs = await rest(`chat_logs?question=eq.${encodeURIComponent("QA pregunta " + ts)}&select=id`, { jwt: A.jwt });
  rec("Registro de preguntas del asistente", logs.data?.length === 1);
  for (const l of logs.data || []) created.chatLogs.push(l.id);

  // Galería: subida directa a R2 (admin) + fila
  const gup = await uploadGalleryImage(A.jwt, "qa-categoria");
  if (gup.ok) {
    const row = await rest("site_gallery", { method: "POST", jwt: A.jwt, body: { category: "qa-categoria", image: gup.url }, prefer: "return=representation" });
    const gid = row.data?.[0]?.id;
    created.gallery.push(gid);
    created.r2.push(gup.url.split("/media-img/")[1]);
    rec("Galería: subida directa a R2 + fila", row.ok && Boolean(gid), `url=${gup.url}`);
  } else {
    rec("Galería: subida directa a R2", false, JSON.stringify(gup.data));
  }

  const ev2 = await rest("events", { method: "POST", jwt: U2.jwt, body: { name: `QA Evento2 ${ts}`, description: "x", price: 0, date_activity: new Date().toISOString(), user_create_id: U2.uid }, prefer: "return=representation" });
  const event2Id = ev2.data?.[0]?.id;
  created.events.push(event2Id);
  const delAcc = await media("delete-account", { method: "POST", jwt: U2.jwt });
  const ev2After = await svc(`events?id=eq.${event2Id}&select=user_create_id`);
  rec("Eliminar cuenta: el evento se conserva con creador null", delAcc.ok && ev2After.data?.[0]?.user_create_id === null);
  if (users.usuario2) users.usuario2.deleted = true;

  console.log("\n===== INFORME =====");
  for (const r of R) console.log(`${r.ok ? "✔" : "✘"}  ${r.name}${r.detail ? `  (${r.detail})` : ""}`);
  console.log(`Total: ${R.filter((r) => r.ok).length}/${R.length} correctas`);
}

async function cleanup() {
  console.log("\n===== LIMPIEZA =====");
  for (const id of created.chatLogs) await svc(`chat_logs?id=eq.${id}`, { method: "DELETE" });
  for (const id of created.polls) {
    await svc(`poll_votes?poll_id=eq.${id}`, { method: "DELETE" });
    await svc(`polls?id=eq.${id}`, { method: "DELETE" });
  }
  for (const id of created.gallery) await svc(`site_gallery?id=eq.${id}`, { method: "DELETE" });
  for (const id of created.offers) {
    await svc(`lottery_entries?offer_id=eq.${id}`, { method: "DELETE" });
    await svc(`lottery_offers?id=eq.${id}`, { method: "DELETE" });
  }
  for (const id of created.events) {
    if (!id) continue;
    await svc(`event_images?event_id=eq.${id}`, { method: "DELETE" });
    await svc(`reserves?event_id=eq.${id}`, { method: "DELETE" });
    await svc(`events?id=eq.${id}`, { method: "DELETE" });
  }
  for (const id of created.activities) if (id) await svc(`activities?id=eq.${id}`, { method: "DELETE" });
  for (const key of created.r2) {
    if (key && users.admin?.jwt) await media("object", { method: "DELETE", jwt: users.admin.jwt, body: { key } });
  }
  for (const u of Object.values(users)) {
    if (!u || u.deleted) continue;
    await fetch(`${SB}/auth/v1/admin/users/${u.uid}`, { method: "DELETE", headers: { apikey: SK, Authorization: `Bearer ${SK}` } });
  }
  console.log("Datos de prueba eliminados (BD y objetos de R2).");
}

try {
  await main();
} catch (e) {
  console.error("ERROR EN LA PRUEBA:", e.message);
} finally {
  await cleanup();
}
