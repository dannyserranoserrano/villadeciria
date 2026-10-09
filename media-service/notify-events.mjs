#!/usr/bin/env node
// ============================================================
// Avisos automáticos: envía por email los eventos nuevos
// (no notificados) a los usuarios suscritos.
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
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
      ...(opts.headers || {}),
    },
  });
  return r;
}

const mailer = nodemailer.createTransport({
  service: "gmail",
  auth: { user: MAIL_USER, pass: MAIL_PSSWD },
});

async function main() {
  const nowIso = new Date().toISOString();
  const r = await sb(
    `events?notified=eq.false&date_activity=gte.${nowIso}` +
      `&select=id,name,description,price,date_activity,activities(name,pay)&order=created_at.asc&limit=20`,
  );
  const events = await r.json();
  if (!Array.isArray(events) || events.length === 0) {
    console.log("Sin eventos nuevos que notificar");
    return;
  }

  const rs = await sb(`newsletter_subscriptions?enabled=eq.true&select=email`);
  const subs = await rs.json();
  const emails = [...new Set((Array.isArray(subs) ? subs : []).map((s) => s.email).filter(Boolean))];
  if (emails.length === 0) {
    console.log("Sin suscriptores activos");
    return;
  }

  for (const ev of events) {
    const fecha = new Date(ev.date_activity).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" });
    const precio = Number(ev.price) > 0 ? `${Number(ev.price).toFixed(2)} €` : "Gratis";
    const subject = `Nuevo evento en Ciria: ${ev.name}`;
    const html = `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
      <h2 style="margin:0 0 8px">${ev.name}</h2>
      <p>${ev.description || ""}</p>
      <p><b>Fecha:</b> ${fecha}<br><b>Precio:</b> ${precio}${
        ev.activities?.name ? `<br><b>Actividad:</b> ${ev.activities.name}` : ""
      }</p>
      <p><a href="${SITE_URL}/eventos/${ev.id}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Ver e inscribirme</a></p>
      <hr style="border:none;border-top:1px solid #e5e7eb">
      <p style="color:#888;font-size:12px">Recibes este correo porque estás suscrito a los avisos de Villa de Ciria. Puedes darte de baja en tu perfil.</p>
    </div>`;

    let sent = 0;
    for (const to of emails) {
      try {
        await mailer.sendMail({ from: `Villa de Ciria <${MAIL_USER}>`, to, subject, html });
        sent++;
      } catch (e) {
        console.error("Error enviando a", to, e.message);
      }
    }

    await sb(`events?id=eq.${ev.id}`, { method: "PATCH", body: JSON.stringify({ notified: true }) });
    console.log(`Evento ${ev.id} "${ev.name}": enviado a ${sent}/${emails.length}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
