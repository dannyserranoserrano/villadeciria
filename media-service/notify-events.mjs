#!/usr/bin/env node
// ============================================================
// Avisos automáticos de Villa de Ciria.
// Envía por email, según las preferencias de cada usuario:
//   - event_notices : nuevos eventos
//   - new_activities: nuevas actividades
//   - new_gallery   : nuevas categorías de galería
//   - reminders     : recordatorio el día antes del evento
// Pensado para ejecutarse periódicamente (systemd timer).
// ============================================================
import "dotenv/config";
import nodemailer from "nodemailer";

const {
  SUPABASE_URL,
  SUPABASE_SECRET_KEY,
  SUPABASE_ANON_KEY,
  MAIL_USER,
  MAIL_PSSWD,
  SITE_URL = "https://villadeciria.com",
} = process.env;

const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
if (!SUPABASE_URL || !key || !MAIL_USER || !MAIL_PSSWD) {
  console.error("Faltan variables (SUPABASE_*, MAIL_*)");
  process.exit(1);
}

async function sb(path, opts = {}) {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
      ...(opts.headers || {}),
    },
  });
}

const mailer = nodemailer.createTransport({
  service: "gmail",
  auth: { user: MAIL_USER, pass: MAIL_PSSWD },
});

const wrap = (inner) =>
  `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
    ${inner}
    <hr style="border:none;border-top:1px solid #e5e7eb">
    <p style="color:#888;font-size:12px">Recibes este correo porque estás suscrito a los avisos de Villa de Ciria. Puedes ajustar tus preferencias en tu perfil.</p>
  </div>`;

async function sendTo(emails, subject, html) {
  let sent = 0;
  for (const to of emails) {
    try {
      await mailer.sendMail({ from: `Villa de Ciria <${MAIL_USER}>`, to, subject, html });
      sent++;
    } catch (e) {
      console.error("Error enviando a", to, e.message);
    }
  }
  return sent;
}

async function getSubscribers() {
  const r = await sb(
    `newsletter_subscriptions?enabled=eq.true&select=email,event_notices,new_activities,new_gallery,reminders`,
  );
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
}

const emailsWhere = (subs, field) => [
  ...new Set(subs.filter((s) => s[field] !== false).map((s) => s.email).filter(Boolean)),
];

async function notifyNewEvents(subs) {
  const r = await sb(
    `events?notified=eq.false&date_activity=gte.${new Date().toISOString()}` +
      `&select=id,name,description,price,date_activity,activities(name)&order=created_at.asc&limit=20`,
  );
  const events = await r.json();
  const emails = emailsWhere(subs, "event_notices");
  for (const ev of Array.isArray(events) ? events : []) {
    const fecha = new Date(ev.date_activity).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" });
    const precio = Number(ev.price) > 0 ? `${Number(ev.price).toFixed(2)} €` : "Gratis";
    const sent = await sendTo(
      emails,
      `Nuevo evento en Ciria: ${ev.name}`,
      wrap(`<h2 style="margin:0 0 8px">${ev.name}</h2>
        <p>${ev.description || ""}</p>
        <p><b>Fecha:</b> ${fecha}<br><b>Precio:</b> ${precio}</p>
        <p><a href="${SITE_URL}/eventos/${ev.id}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Ver e inscribirme</a></p>`),
    );
    await sb(`events?id=eq.${ev.id}`, { method: "PATCH", body: JSON.stringify({ notified: true }) });
    console.log(`Evento ${ev.id} "${ev.name}": ${sent}/${emails.length}`);
  }
}

async function notifyNewActivities(subs) {
  const r = await sb(`site_activities?notified=eq.false&select=id,name,description&limit=20`);
  const acts = await r.json();
  const emails = emailsWhere(subs, "new_activities");
  for (const a of Array.isArray(acts) ? acts : []) {
    const sent = await sendTo(
      emails,
      `Nueva actividad en Ciria: ${a.name}`,
      wrap(`<h2 style="margin:0 0 8px">${a.name}</h2><p>${a.description || ""}</p>
        <p><a href="${SITE_URL}/#actividades">Ver actividades</a></p>`),
    );
    await sb(`site_activities?id=eq.${a.id}`, { method: "PATCH", body: JSON.stringify({ notified: true }) });
    console.log(`Actividad ${a.id} "${a.name}": ${sent}/${emails.length}`);
  }
}

async function notifyNewGallery(subs) {
  const r = await sb(`site_gallery_categories?notified=eq.false&select=key,title,description&limit=20`);
  const cats = await r.json();
  const emails = emailsWhere(subs, "new_gallery");
  for (const c of Array.isArray(cats) ? cats : []) {
    const sent = await sendTo(
      emails,
      `Nueva galería en Ciria: ${c.title}`,
      wrap(`<h2 style="margin:0 0 8px">${c.title}</h2><p>${c.description || ""}</p>
        <p><a href="${SITE_URL}/#galeria">Ver galería</a></p>`),
    );
    await sb(`site_gallery_categories?key=eq.${c.key}`, { method: "PATCH", body: JSON.stringify({ notified: true }) });
    console.log(`Galería ${c.key} "${c.title}": ${sent}/${emails.length}`);
  }
}

async function sendReminders(subs) {
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 3600 * 1000).toISOString();
  const r = await sb(
    `events?reminded=eq.false&date_activity=gte.${now.toISOString()}&date_activity=lte.${soon}` +
      `&select=id,name,date_activity&limit=20`,
  );
  const events = await r.json();
  const emails = emailsWhere(subs, "reminders");
  for (const ev of Array.isArray(events) ? events : []) {
    const fecha = new Date(ev.date_activity).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" });
    const sent = await sendTo(
      emails,
      `Recordatorio: mañana es "${ev.name}"`,
      wrap(`<h2 style="margin:0 0 8px">Recordatorio</h2>
        <p>Mañana se celebra <b>${ev.name}</b> (${fecha}). ¡No te lo pierdas!</p>
        <p><a href="${SITE_URL}/eventos/${ev.id}">Ver evento</a></p>`),
    );
    await sb(`events?id=eq.${ev.id}`, { method: "PATCH", body: JSON.stringify({ reminded: true }) });
    console.log(`Recordatorio evento ${ev.id} "${ev.name}": ${sent}/${emails.length}`);
  }
}

async function main() {
  const subs = await getSubscribers();
  if (subs.length === 0) {
    console.log("Sin suscriptores activos");
    return;
  }
  await notifyNewEvents(subs);
  await notifyNewActivities(subs);
  await notifyNewGallery(subs);
  await sendReminders(subs);
  console.log("Avisos procesados");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
