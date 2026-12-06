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
import dns from "node:dns";
import nodemailer from "nodemailer";

// La máquina no tiene IPv6 de salida; evita que fetch intente AAAA primero.
dns.setDefaultResultOrder("ipv4first");
import webpush from "web-push";
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { waConfigured, waStatus, waSendGroupText, waSendText, waSendPost, waSendPostToGroup } from "./whatsapp.js";
import { buildSocialReport, renderSocialReportHtml, socialReportConfigured } from "./social-report.mjs";
import {
  publishToFacebook,
  publishToInstagram,
  generateSocialCaption,
  generateImageCaption,
  generateText,
  socialPublishConfigured,
} from "./social-publish.mjs";
import { executeAutomation } from "./automation-run.mjs";
import { backupDatabase } from "./backup-db.mjs";
import { sendAlert, alertsConfigured, escapeAlert } from "./alerts.mjs";
import { evaluateWaSession } from "./wa-session-alert.mjs";
import { PUBLIC_URL, SITE_URL } from "./site.mjs";

const execFileAsync = promisify(execFile);
if (!alertsConfigured) {
  console.warn("Avisos de incidencias desactivados: configura ALERT_TELEGRAM_BOT_TOKEN en media-service/.env");
}

const {
  SUPABASE_URL,
  SUPABASE_SECRET_KEY,
  SUPABASE_ANON_KEY,
  MAIL_USER,
  MAIL_PSSWD,
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY,
  VAPID_SUBJECT = "mailto:villadeciria@gmail.com",
} = process.env;

const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
if (!SUPABASE_URL || !key || !MAIL_USER || !MAIL_PSSWD) {
  console.error("Faltan variables (SUPABASE_*, MAIL_*)");
  process.exit(1);
}

const pushEnabled = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
if (pushEnabled) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

// ¿Publicar los avisos automáticos también en el grupo de WhatsApp?
const GROUP_NOTIFY =
  String(process.env.WHATSAPP_NOTIFY_GROUP || "").toLowerCase() === "true" &&
  waConfigured &&
  Boolean(process.env.WHATSAPP_GROUP_ID);

// Publica un texto en el grupo de WhatsApp (si está activado y configurado).
// Si se indica `target`, se envía a ese chat; si no, al grupo por defecto.
async function notifyGroup(text, target) {
  if (!(await groupNotifyEnabled())) return 0;
  try {
    if (target) await waSendText(target, text);
    else await waSendGroupText(text);
    return 1;
  } catch (e) {
    console.error("WhatsApp grupo:", e.message);
    return 0;
  }
}

// Estado del saludo diario (lo escribe actions.mjs).
const WEATHER_STATE = join(dirname(fileURLToPath(import.meta.url)), ".daily-weather");



// Informe semanal de redes (Facebook/Instagram).
const SOCIAL_REPORT = String(process.env.SOCIAL_REPORT || "").toLowerCase() === "true";
const SOCIAL_REPORT_DAY = Number(process.env.SOCIAL_REPORT_DAY ?? 1); // 0=domingo, 1=lunes
const SOCIAL_REPORT_HOUR = Number(process.env.SOCIAL_REPORT_HOUR ?? 9);
const SOCIAL_REPORT_STATE = join(dirname(fileURLToPath(import.meta.url)), ".social-report");

// Auto-publicación diaria en Facebook/Instagram (foto de la galería + texto IA).
const SOCIAL_AUTOPUBLISH = String(process.env.SOCIAL_AUTOPUBLISH || "").toLowerCase() === "true";
const SOCIAL_AUTOPUBLISH_HOUR = Number(process.env.SOCIAL_AUTOPUBLISH_HOUR ?? 11);
const SOCIAL_AUTOPUBLISH_STATE = join(dirname(fileURLToPath(import.meta.url)), ".social-autopublish");
const DB_BACKUP_STATE = join(dirname(fileURLToPath(import.meta.url)), ".db-backup");

// Hora (0-23) a la que se envía el resumen diario de lotería.
const LOTTERY_DIGEST_HOUR = Number(process.env.LOTTERY_DIGEST_HOUR ?? 20);
const DIGEST_STATE = join(dirname(fileURLToPath(import.meta.url)), ".lottery-digest");

// Vigilancia de salud: avisa por Telegram cuando un servicio cae o se recupera.
// HEALTHCHECK_URL es opcional (ping externo tipo healthchecks.io / dead man's switch).
const HEALTH_STATE = join(dirname(fileURLToPath(import.meta.url)), ".health-state");
const WA_STATE = join(dirname(fileURLToPath(import.meta.url)), ".wa-session-state");
const WA_WEBHOOK_STATE = join(dirname(fileURLToPath(import.meta.url)), ".wa-webhook-state");
const HEALTHCHECK_URL = process.env.HEALTHCHECK_URL || "";
const WA_REMINDER_HOURS = Number(process.env.WA_ALERT_REMINDER_HOURS ?? 12);
const WA_STALE_HOURS = Number(process.env.WA_WEBHOOK_STALE_HOURS ?? 4);
const HEALTH_CHECKS = [
  { key: "media", label: "Servicio de medios", url: "http://127.0.0.1:8100/health" },
  { key: "chat", label: "Asistente (chat)", url: "http://127.0.0.1:8099/" },
  { key: "n8n", label: "n8n", url: "http://127.0.0.1:5678/healthz" },
  { key: "openwa", label: "OpenWA (WhatsApp)", url: "http://127.0.0.1:2785/api/health/ready" },
  { key: "web", label: "Página web", url: `${SITE_URL}/` },
];
const HEALTH_UNITS = ["villadeciria-media", "villadeciria-telegram", "chat-api", "apache2"];

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}

function writeJson(file, value) {
  try {
    writeFileSync(file, JSON.stringify(value));
  } catch {
    /* ignore */
  }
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

// Configuración de automatizaciones (tabla `automations`, editable desde el panel).
let _autoCache = { at: 0, map: {} };
async function automations() {
  if (Date.now() - _autoCache.at < 60000) return _autoCache.map;
  try {
    const r = await sb("automations?select=key,enabled,hour,minutes,day,config");
    const rows = await r.json();
    const map = {};
    for (const a of Array.isArray(rows) ? rows : []) map[a.key] = a;
    _autoCache = { at: Date.now(), map };
  } catch {
    _autoCache = { at: Date.now(), map: _autoCache.map };
  }
  return _autoCache.map;
}

// ¿Publicar avisos en el grupo? (automatización o entorno).
async function groupNotifyEnabled() {
  const a = (await automations()).whatsapp_notify_group;
  return a ? a.enabled : false;
}

// ¿Publicar en el grupo este tipo de aviso (events/activities/gallery)?
async function groupNotifyType(type) {
  const a = (await automations()).whatsapp_notify_group;
  if (!a || !a.enabled) return false;
  const c = a.config || {};
  return c[type] !== false;
}

// ¿Enviar por correo este tipo de aviso (events/activities/gallery/reminders)?
async function emailNotifyType(type) {
  const a = (await automations()).email_notify;
  if (!a || !a.enabled) return false;
  const c = a.config || {};
  return c[type] !== false;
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
    <p style="font-size:12px"><a href="${PUBLIC_URL}">${PUBLIC_URL}</a></p>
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
    `newsletter_subscriptions?enabled=eq.true&select=user_id,email,event_notices,new_activities,new_gallery,reminders`,
  );
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
}

const emailsWhere = (subs, field) => [
  ...new Set(subs.filter((s) => s[field] !== false).map((s) => s.email).filter(Boolean)),
];

async function getPushSubs() {
  const r = await sb(`push_subscriptions?select=user_id,subscription`);
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
}

async function sendPush(pushSubs, payload) {
  if (!pushEnabled) return 0;
  let sent = 0;
  for (const s of pushSubs) {
    try {
      await webpush.sendNotification(s.subscription, JSON.stringify(payload));
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        await sb(`push_subscriptions?user_id=eq.${s.user_id}`, { method: "DELETE" });
      } else {
        console.error("Error push:", e.message);
      }
    }
  }
  return sent;
}

async function notifyNewEvents(subs, pushSubs = []) {
  const r = await sb(
    `events?notified=eq.false&date_activity=gte.${new Date().toISOString()}` +
      `&select=id,name,description,price,date_activity,activities(name)&order=created_at.asc&limit=20`,
  );
  const events = await r.json();
  const emails = (await emailNotifyType("events")) ? emailsWhere(subs, "event_notices") : [];
  const pushRecipients = pushSubs.filter((p) => {
    const s = subs.find((x) => x.user_id === p.user_id);
    return !s || s.event_notices !== false;
  });
  for (const ev of Array.isArray(events) ? events : []) {
    const fecha = new Date(ev.date_activity).toLocaleString("es-ES", { timeZone: "Europe/Madrid", dateStyle: "long", timeStyle: "short" });
    const precio =
      ev.price === null || ev.price === undefined || ev.price === ""
        ? "Sin definir"
        : Number(ev.price) > 0
          ? `${Number(ev.price).toFixed(2)} €`
          : null;
    const sent = await sendTo(
      emails,
      `Nuevo evento en Ciria: ${ev.name}`,
      wrap(`<h2 style="margin:0 0 8px">${ev.name}</h2>
        <p>${ev.description || ""}</p>
        <p><b>Fecha:</b> ${fecha}${precio ? `<br><b>Precio:</b> ${precio}` : ""}</p>
        <p><a href="${SITE_URL}/eventos/${ev.id}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Ver e inscribirme</a></p>`),
    );
    const pushed = await sendPush(pushRecipients, {
      title: `Nuevo evento: ${ev.name}`,
      body: `${fecha}${precio ? ` · ${precio}` : ""}`,
      url: `${SITE_URL}/eventos/${ev.id}`,
    });
    await sb(`events?id=eq.${ev.id}`, { method: "PATCH", body: JSON.stringify({ notified: true }) });
    if (await groupNotifyType("events")) {
      await notifyGroup(`📅 Nuevo evento en Ciria: ${ev.name}\n${fecha}${precio ? ` · ${precio}` : ""}\n${SITE_URL}/eventos/${ev.id}`);
      await markRun("whatsapp_notify_group");
    }
    console.log(`Evento ${ev.id} "${ev.name}": ${sent}/${emails.length} email, ${pushed}/${pushRecipients.length} push`);
  }
}

async function notifyNewActivities(subs) {
  const r = await sb(`site_activities?notified=eq.false&select=id,name,description&limit=20`);
  const acts = await r.json();
  const emails = (await emailNotifyType("activities")) ? emailsWhere(subs, "new_activities") : [];
  for (const a of Array.isArray(acts) ? acts : []) {
    const sent = await sendTo(
      emails,
      `Nueva actividad en Ciria: ${a.name}`,
      wrap(`<h2 style="margin:0 0 8px">${a.name}</h2><p>${a.description || ""}</p>
        <p><a href="${SITE_URL}/#actividades">Ver actividades</a></p>`),
    );
    await sb(`site_activities?id=eq.${a.id}`, { method: "PATCH", body: JSON.stringify({ notified: true }) });
    if (await groupNotifyType("activities")) {
      await notifyGroup(`🎉 Nueva actividad en Ciria: ${a.name}\n${SITE_URL}/#actividades`);
      await markRun("whatsapp_notify_group");
    }
    console.log(`Actividad ${a.id} "${a.name}": ${sent}/${emails.length}`);
  }
}

async function notifyNewGallery(subs) {
  const r = await sb(`site_gallery_categories?notified=eq.false&visible=eq.true&select=key,title,description&limit=20`);
  const cats = await r.json();
  const emails = (await emailNotifyType("gallery")) ? emailsWhere(subs, "new_gallery") : [];
  for (const c of Array.isArray(cats) ? cats : []) {
    const sent = await sendTo(
      emails,
      `Nueva galería en Ciria: ${c.title}`,
      wrap(`<h2 style="margin:0 0 8px">${c.title}</h2><p>${c.description || ""}</p>
        <p><a href="${SITE_URL}/#galeria">Ver galería</a></p>`),
    );
    await sb(`site_gallery_categories?key=eq.${c.key}`, { method: "PATCH", body: JSON.stringify({ notified: true }) });
    if (await groupNotifyType("gallery")) {
      await notifyGroup(`🖼️ Nueva galería en Ciria: ${c.title}\n${SITE_URL}/#galeria`);
      await markRun("whatsapp_notify_group");
    }
    console.log(`Galería ${c.key} "${c.title}": ${sent}/${emails.length}`);
  }
}

async function sendReminders(subs, pushSubs = []) {
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 3600 * 1000).toISOString();
  const r = await sb(
    `events?reminded=eq.false&date_activity=gte.${now.toISOString()}&date_activity=lte.${soon}` +
      `&select=id,name,date_activity&limit=20`,
  );
  const events = await r.json();
  const emails = (await emailNotifyType("reminders")) ? emailsWhere(subs, "reminders") : [];
  for (const ev of Array.isArray(events) ? events : []) {
    const fecha = new Date(ev.date_activity).toLocaleString("es-ES", { timeZone: "Europe/Madrid", dateStyle: "long", timeStyle: "short" });
    const sent = await sendTo(
      emails,
      `Recordatorio: mañana es "${ev.name}"`,
      wrap(`<h2 style="margin:0 0 8px">Recordatorio</h2>
        <p>Mañana se celebra <b>${ev.name}</b> (${fecha}). ¡No te lo pierdas!</p>
        <p><a href="${SITE_URL}/eventos/${ev.id}">Ver evento</a></p>`),
    );
    // Push a quienes se han apuntado (tienen reserva) a este evento.
    let pushed = 0;
    try {
      const rr = await sb(`reserves?event_id=eq.${ev.id}&select=user_id`);
      const rows = await rr.json();
      const userIds = new Set((Array.isArray(rows) ? rows : []).map((x) => x.user_id).filter(Boolean));
      const recipients = pushSubs.filter(
        (p) => userIds.has(p.user_id) && (subs.find((s) => s.user_id === p.user_id)?.reminders ?? true) !== false,
      );
      if (recipients.length) {
        pushed = await sendPush(recipients, {
          title: `Recordatorio: ${ev.name}`,
          body: `Mañana es «${ev.name}» (${fecha}).`,
          url: `${SITE_URL}/eventos/${ev.id}`,
        });
      }
    } catch (e) {
      console.error("Push recordatorio:", e.message);
    }
    await sb(`events?id=eq.${ev.id}`, { method: "PATCH", body: JSON.stringify({ reminded: true }) });
    console.log(`Recordatorio evento ${ev.id} "${ev.name}": ${sent}/${emails.length} email, ${pushed} push`);
  }
  if (await emailNotifyType("reminders")) await markRun("email_notify");
}

// Resumen diario de solicitudes de lotería para quien publicó la oferta.
// Se envía una vez al día (a partir de LOTTERY_DIGEST_HOUR) solo si hay apuntes
// nuevos sin avisar, con estado del pago, número de boletos y comprador.
function readDigestDate() {
  try {
    return JSON.parse(readFileSync(DIGEST_STATE, "utf8")).date;
  } catch {
    return null;
  }
}

function writeDigestDate(date) {
  try {
    writeFileSync(DIGEST_STATE, JSON.stringify({ date }));
  } catch (e) {
    console.error("No se pudo guardar el estado del resumen de lotería:", e.message);
  }
}

const money = (n) => Number(n || 0).toFixed(2);

async function notifyLotteryDigest() {
  const a = (await automations()).lottery_digest;
  if (!a || !a.enabled) return;
  const hour0 = a?.hour ?? LOTTERY_DIGEST_HOUR;
  const now = new Date();
  if (a.end_at && now > new Date(a.end_at)) return false;
  const today = now.toISOString().slice(0, 10);
  if (readDigestDate() === today) return;
  if (now.getHours() < hour0) return;

  const r = await sb(
    `lottery_entries?notified=eq.false&select=id,offer_id,name,reference,quantity,amount,paid,` +
      `lottery_offers(title,user_id,contact_email),payment_methods(name)&order=created_at.asc&limit=500`,
  );
  const entries = await r.json();
  if (!Array.isArray(entries) || entries.length === 0) {
    writeDigestDate(today);
    await markRun("lottery_digest");
    return;
  }

  // Agrupa las solicitudes nuevas por oferta.
  const offers = {};
  for (const e of entries) {
    const o = e.lottery_offers;
    if (!o) continue;
    (offers[e.offer_id] ||= { title: o.title, user_id: o.user_id, contact_email: o.contact_email, items: [] }).items.push(e);
  }

  const userIds = [...new Set(Object.values(offers).map((o) => o.user_id).filter(Boolean))];
  const emailByUser = {};
  if (userIds.length) {
    const rr = await sb(`newsletter_subscriptions?user_id=in.(${userIds.join(",")})&select=user_id,email`);
    const rows = await rr.json();
    (Array.isArray(rows) ? rows : []).forEach((s) => {
      if (s.email) emailByUser[s.user_id] = s.email;
    });
  }

  for (const offer of Object.values(offers)) {
    const to = offer.contact_email || emailByUser[offer.user_id];
    if (!to) continue;

    const totalBoletos = offer.items.reduce((n, e) => n + (e.quantity || 0), 0);
    const totalImporte = offer.items.reduce((n, e) => n + Number(e.amount || 0), 0);
    const rows = offer.items
      .map(
        (e) => `<tr>
          <td style="padding:6px 8px;border-bottom:1px solid #eee">${e.name}${e.reference ? ` <span style="color:#888">(${e.reference})</span>` : ""}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:center">${e.quantity}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${money(e.amount)} €</td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee">${e.paid ? "Pagado" : "Pendiente"}${e.payment_methods?.name ? ` (${e.payment_methods.name})` : ""}</td>
        </tr>`,
      )
      .join("");

    const html = wrap(`<h2 style="margin:0 0 8px">Nuevas solicitudes de tu lotería</h2>
      <p><b>${offer.title}</b></p>
      <table style="border-collapse:collapse;width:100%;font-size:14px">
        <thead><tr>
          <th style="text-align:left;padding:6px 8px;border-bottom:2px solid #ddd">Comprador</th>
          <th style="padding:6px 8px;border-bottom:2px solid #ddd">Boletos</th>
          <th style="text-align:right;padding:6px 8px;border-bottom:2px solid #ddd">Importe</th>
          <th style="text-align:left;padding:6px 8px;border-bottom:2px solid #ddd">Pago</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="margin-top:12px">Total: <b>${totalBoletos}</b> boleto(s) · <b>${money(totalImporte)} €</b></p>
      <p><a href="${SITE_URL}/loteria" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Ver la oferta</a></p>`);

    await sendTo([to], `Solicitudes de lotería: ${offer.title}`, html);
    await sb(`lottery_entries?id=in.(${offer.items.map((e) => e.id).join(",")})`, {
      method: "PATCH",
      body: JSON.stringify({ notified: true }),
    });
    console.log(`Lotería "${offer.title}": ${offer.items.length} solicitud(es) avisadas a ${to}`);

    if (pushEnabled && offer.user_id) {
      const pr = await sb(`push_subscriptions?user_id=eq.${offer.user_id}&select=user_id,subscription`);
      const pushRows = await pr.json();
      if (Array.isArray(pushRows) && pushRows.length) {
        await sendPush(pushRows, {
          title: "Nuevas solicitudes de lotería",
          body: `${offer.items.length} solicitud(es) en "${offer.title}"`,
          url: `${SITE_URL}/loteria`,
        });
      }
    }
  }

  writeDigestDate(today);
  await markRun("lottery_digest");
}

// Avisa al comprador cuando el organizador retira su compra de lotería.
async function notifyLotteryRemovals() {
  const r = await sb(
    `lottery_removals?sent=eq.false&select=id,offer_title,buyer_user_id,buyer_email,buyer_name,quantity,amount,reason&order=created_at.asc&limit=100`,
  );
  const rows = await r.json();
  if (!Array.isArray(rows) || rows.length === 0) return;

  // Respaldo del correo del comprador si no se guardó en el apunte.
  const missing = [...new Set(rows.filter((x) => !x.buyer_email && x.buyer_user_id).map((x) => x.buyer_user_id))];
  const emailByUser = {};
  if (missing.length) {
    const rr = await sb(`newsletter_subscriptions?user_id=in.(${missing.join(",")})&select=user_id,email`);
    const subs = await rr.json();
    (Array.isArray(subs) ? subs : []).forEach((s) => {
      if (s.email) emailByUser[s.user_id] = s.email;
    });
  }

  for (const row of rows) {
    const to = row.buyer_email || emailByUser[row.buyer_user_id];
    if (to) {
      const detalle = `${row.quantity ?? 1} boleto(s)${Number(row.amount) > 0 ? ` · ${money(row.amount)} €` : ""}`;
      const sent = await sendTo(
        [to],
        `Se ha retirado tu compra de lotería: ${row.offer_title || ""}`,
        wrap(`<h2 style="margin:0 0 8px">Compra retirada</h2>
          <p>Tu apunte en <b>${row.offer_title || "la lotería"}</b> (${detalle}) ha sido retirado por el organizador.</p>
          <p><b>Motivo:</b> ${row.reason}</p>
          <p><a href="${SITE_URL}/loteria">Ver la lotería</a></p>`),
      );
      console.log(`Retirada lotería ${row.id} avisada a ${to} (${sent})`);
    } else {
      console.log(`Retirada lotería ${row.id}: sin correo del comprador`);
    }
    await sb(`lottery_removals?id=eq.${row.id}`, { method: "PATCH", body: JSON.stringify({ sent: true }) });
  }
}

// Elimina eventos/loterías ya pasados y avisa al organizador.
async function emailByUserIds(userIds) {
  const out = {};
  if (!userIds.length) return out;
  const rr = await sb(`newsletter_subscriptions?user_id=in.(${userIds.join(",")})&select=user_id,email`);
  const subs = await rr.json();
  (Array.isArray(subs) ? subs : []).forEach((s) => {
    if (s.email) out[s.user_id] = s.email;
  });
  return out;
}

async function cleanupExpiredEvents() {
  const r = await sb(
    `events?date_activity=lt.${new Date().toISOString()}&select=id,name,date_activity,user_create_id,contact_email&limit=50`,
  );
  const events = await r.json();
  if (!Array.isArray(events) || events.length === 0) return;
  const emails = await emailByUserIds([...new Set(events.map((e) => e.user_create_id).filter(Boolean))]);
  for (const ev of events) {
    const to = ev.contact_email || emails[ev.user_create_id];
    if (to) {
      await sendTo(
        [to],
        `Tu evento "${ev.name}" se ha eliminado`,
        wrap(`<h2 style="margin:0 0 8px">Evento eliminado</h2>
          <p>El evento <b>${ev.name}</b> (${new Date(ev.date_activity).toLocaleDateString("es", { timeZone: "Europe/Madrid" })}) ya ha pasado, así que se ha eliminado de la web.</p>`),
      );
    }
    await sb(`events?id=eq.${ev.id}`, { method: "DELETE" });
    console.log(`Evento ${ev.id} "${ev.name}" eliminado (ya pasado).`);
  }
}

async function cleanupExpiredLotteries() {
  const today = new Date().toISOString().slice(0, 10);
  const r = await sb(
    `lottery_offers?deadline=lt.${today}&select=id,title,deadline,user_id,contact_email&limit=50`,
  );
  const offers = await r.json();
  if (!Array.isArray(offers) || offers.length === 0) return;
  const emails = await emailByUserIds([...new Set(offers.map((o) => o.user_id).filter(Boolean))]);
  for (const o of offers) {
    const to = o.contact_email || emails[o.user_id];
    if (to) {
      await sendTo(
        [to],
        `Tu venta de lotería "${o.title}" se ha cerrado`,
        wrap(`<h2 style="margin:0 0 8px">Venta de lotería cerrada</h2>
          <p>La venta <b>${o.title}</b> (fecha límite ${o.deadline}) ya ha pasado, así que se ha cerrado y ya no se puede solicitar. Se conserva en el historial.</p>`),
      );
    }
    await sb(`lottery_offers?id=eq.${o.id}`, {
      method: "PATCH",
      body: JSON.stringify({ active: false }),
    });
    console.log(`Lotería ${o.id} "${o.title}" cerrada (ya pasada).`);
  }
}

// Correos de confirmación encolados por la web (reservas y apuntes).
async function processEmailQueue() {
  const r = await sb(`email_queue?sent=eq.false&select=id,to_email,subject,html&order=created_at.asc&limit=100`);
  const rows = await r.json();
  let failed = 0;
  if (Array.isArray(rows) && rows.length) {
    for (const row of rows) {
      const sent = await sendTo([row.to_email], row.subject, wrap(row.html));
      if (!sent) failed++;
      else await sb(`email_queue?id=eq.${row.id}`, { method: "PATCH", body: JSON.stringify({ sent: true }) });
      console.log(`Confirmación ${row.id} a ${row.to_email} (${sent})`);
    }
  }
  if (failed) {
    await sendAlert(
      `🔴 ${failed} correo(s) de confirmación no se pudieron enviar. Revisa la configuración de correo en el panel Estado.`,
      { key: "email-queue", repeatHours: 6 },
    );
  }
  // Limpieza: borra los correos enviados de hace más de 7 días.
  const cutoff = new Date(Date.now() - 7 * 86400000).toISOString();
  await sb(`email_queue?sent=eq.true&created_at=lt.${cutoff}`, { method: "DELETE" });
}

// Retención: borra las preguntas del asistente de hace más de un año.
async function cleanupChatLogs() {
  const cutoff = new Date(Date.now() - 365 * 86400000).toISOString();
  await sb(`chat_logs?created_at=lt.${cutoff}`, { method: "DELETE" });
}

function readDayState(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8")).date;
  } catch {
    return null;
  }
}

function writeDayState(file, date) {
  try {
    writeFileSync(file, JSON.stringify({ date }));
  } catch (e) {
    console.error("No se pudo guardar el estado:", e.message);
  }
}

// Registra la última ejecución de una automatización del sistema (para el panel).
async function markRun(key) {
  try {
    await sb(`automations?key=eq.${key}`, {
      method: "PATCH",
      body: JSON.stringify({ last_run: new Date().toISOString() }),
    });
  } catch (e) {
    console.error(`No se pudo guardar last_run de ${key}:`, e.message);
  }
}

// Recupera la última ejecución de las automatizaciones con fichero de estado
// (por si no se registró al ejecutarse), usando la fecha de modificación.
async function syncLastRuns() {
  const known = {
    auto_publish: SOCIAL_AUTOPUBLISH_STATE,
    daily_weather: WEATHER_STATE,
    social_report: SOCIAL_REPORT_STATE,
    db_backup: DB_BACKUP_STATE,
    lottery_digest: DIGEST_STATE,
  };
  let rows;
  try {
    rows = await (await sb("automations?select=key,last_run")).json();
  } catch {
    return;
  }
  const byKey = {};
  for (const a of Array.isArray(rows) ? rows : []) byKey[a.key] = a;
  for (const [key, file] of Object.entries(known)) {
    let mtime;
    try {
      mtime = statSync(file).mtime;
    } catch {
      continue;
    }
    const prev = byKey[key]?.last_run ? new Date(byKey[key].last_run).getTime() : 0;
    if (mtime.getTime() <= prev) continue;
    await sb(`automations?key=eq.${key}`, {
      method: "PATCH",
      body: JSON.stringify({ last_run: mtime.toISOString() }),
    });
  }
}

// Informe semanal de métricas de redes por correo (una vez por semana).
async function notifySocialReport() {
  const a = (await automations()).social_report;
  if (!a || !a.enabled) return;
  const day0 = a?.day ?? SOCIAL_REPORT_DAY;
  const hour0 = a?.hour ?? SOCIAL_REPORT_HOUR;
  if (!socialReportConfigured) return;
  const now = new Date();
  if (a.end_at && now > new Date(a.end_at)) return false;
  const today = now.toISOString().slice(0, 10);
  if (readDayState(SOCIAL_REPORT_STATE) === today) return;
  if (now.getDay() !== day0) return;
  if (now.getHours() < hour0) return;
  try {
    const report = await buildSocialReport();
    const sent = await sendTo([MAIL_USER], "Informe de redes — Villa de Ciria", renderSocialReportHtml(report));
    writeDayState(SOCIAL_REPORT_STATE, today);
    await markRun("social_report");
    console.log(`Informe de redes enviado (${sent})`);
  } catch (e) {
    console.error("Informe de redes:", e.message);
  }
}

// Aviso al grupo cuando se añaden fotos nuevas a la galería (agrupado).
async function processWhatsappQueue() {
  const a = (await automations()).gallery_notify;
  if (!a || !a.enabled || !(await groupNotifyEnabled())) return;
  const r = await sb(`whatsapp_queue?sent=eq.false&select=id&limit=500`);
  const rows = await r.json();
  if (!Array.isArray(rows) || rows.length === 0) return;
  const n = rows.length;
  const text =
    n === 1
      ? `📸 ¡Nueva foto en la galería de la web! Échale un vistazo: ${SITE_URL}/#galeria`
      : `📸 ¡Se han añadido ${n} fotos nuevas a la galería! Échales un vistazo: ${SITE_URL}/#galeria`;
  const ok = await notifyGroup(text, a.target);
  if (ok) {
    await sb(`whatsapp_queue?id=in.(${rows.map((x) => x.id).join(",")})`, {
      method: "PATCH",
      body: JSON.stringify({ sent: true }),
    });
    await markRun("gallery_notify");
    console.log(`Galería: aviso al grupo por ${n} foto(s)`);
  }
  // Limpieza: borra los avisos enviados de hace más de 7 días.
  const cutoff = new Date(Date.now() - 7 * 86400000).toISOString();
  await sb(`whatsapp_queue?sent=eq.true&created_at=lt.${cutoff}`, { method: "DELETE" });
}

// Auto-publicación diaria: elige una foto de la galería, genera el texto con IA
// y publica en Facebook e Instagram.
async function autoPublishDaily() {
  const a = (await automations()).auto_publish;
  if (!a || !a.enabled) return;
  if (!socialPublishConfigured) return;
  const start = (a?.hour ?? SOCIAL_AUTOPUBLISH_HOUR) * 60 + (a?.minutes ?? 0);
  const now = new Date();
  if (a.end_at && now > new Date(a.end_at)) return false;
  const today = now.toISOString().slice(0, 10);
  if (readDayState(SOCIAL_AUTOPUBLISH_STATE) === today) return;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (nowMin < start || nowMin >= start + 360) return;
  const cfg = a.config || {};
  const networks = Array.isArray(cfg.networks) && cfg.networks.length ? cfg.networks : ["facebook", "instagram"];
  try {
    const image = cfg.image === "url" && cfg.image_url ? cfg.image_url : await randomGalleryImage();
    if (!image) return;
    const caption = await generateImageCaption(image).catch(() =>
      generateSocialCaption("Villa de Ciria", "Foto del pueblo de Ciria para redes sociales"),
    );
    const res = {};
    if (networks.includes("facebook")) {
      try { res.facebook = await publishToFacebook(caption, image); } catch (e) { res.facebook = `error: ${e.message}`; }
    }
    if (networks.includes("instagram")) {
      try { res.instagram = await publishToInstagram(caption, image); } catch (e) { res.instagram = `error: ${e.message}`; }
    }
    for (const net of networks) {
      const val = res[net];
      const ok = typeof val === "string" && !val.startsWith("error");
      await sb("social_posts", {
        method: "POST",
        body: JSON.stringify({
          network: net,
          body: caption,
          image_url: image,
          source_type: "gallery",
          status: ok ? "published" : "failed",
          published_at: ok ? new Date().toISOString() : null,
          external_id: ok ? val : null,
          error: ok ? null : val,
        }),
      });
    }
    writeDayState(SOCIAL_AUTOPUBLISH_STATE, today);
    await markRun("auto_publish");
    const failed = networks.filter((n) => typeof res[n] === "string" && res[n].startsWith("error"));
    if (failed.length) {
      await sendAlert(`🔴 Auto-publicación diaria falló en ${failed.join(", ")}:\n${failed.map((n) => escapeAlert(res[n])).join("\n")}`, { key: "autopublish", repeatHours: 6 });
    }
    console.log(`Auto-publicación diaria (${networks.join(", ")}):`, res);
  } catch (e) {
    console.error("Auto-publicación:", e.message);
    await sendAlert(`🔴 Auto-publicación diaria falló: ${escapeAlert(e.message)}`, { key: "autopublish", repeatHours: 6 });
  }
}

// Publica las publicaciones programadas (social_posts) al llegar su hora.
// Ventana de 24 h para no soltar de golpe una cola antigua tras un parón.
async function publishScheduledPosts() {
  const { FB_PAGE_ID, FB_PAGE_TOKEN, IG_USER_ID } = process.env;
  const nowIso = new Date().toISOString();
  const cutoff = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const r = await sb(
    `social_posts?status=eq.scheduled&scheduled_at=lte.${nowIso}&scheduled_at=gte.${cutoff}` +
      `&select=id,network,body,image_url,image_urls,target&order=scheduled_at.asc&limit=50`,
  );
  const posts = await r.json();
  for (const p of Array.isArray(posts) ? posts : []) {
    const images = Array.isArray(p.image_urls) && p.image_urls.length
      ? p.image_urls
      : (p.image_url ? [p.image_url] : []);
    let externalId = null;
    let auto = false;
    let error = null;
    try {
      if (p.network === "facebook" && FB_PAGE_ID && FB_PAGE_TOKEN) {
        externalId = await publishToFacebook(p.body, images);
        auto = true;
      } else if (p.network === "instagram" && IG_USER_ID && FB_PAGE_TOKEN) {
        externalId = await publishToInstagram(p.body, images);
        auto = true;
      } else if (p.network === "whatsapp") {
        externalId = await (p.target ? waSendPost(p.target, p.body, images) : waSendPostToGroup(p.body, images));
        auto = true;
      }
      // Otras redes se marcan como publicadas (a mano).
    } catch (e) {
      error = e.message;
    }
    await sb(`social_posts?id=eq.${p.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: error ? "failed" : "published",
        published_at: error ? null : new Date().toISOString(),
        external_id: error ? null : externalId,
        error,
      }),
    });
    if (error) {
      console.error(`Publicación programada ${p.id} (${p.network}) falló:`, error);
      await sendAlert(`🔴 Publicación programada ${p.id} (${p.network}) falló:\n${escapeAlert(error)}`, { key: `post-${p.id}`, repeatHours: 6 });
    } else {
      console.log(`Publicación programada ${p.id} (${p.network})${images && images.length ? " [imagen]" : ""}${auto ? "" : " [marcada]"} publicada`);
    }
  }
}

// Foto aleatoria de la galería (para automatizaciones con imagen).
async function randomGalleryImage() {
  const r = await sb("site_gallery?select=image&limit=500");
  const rows = await r.json();
  const imgs = (Array.isArray(rows) ? rows : []).filter((x) => x.image);
  if (!imgs.length) return null;
  return imgs[Math.floor(Math.random() * imgs.length)].image;
}

function shouldRunNow(a) {
  const now = new Date();
  if (a.end_at && now > new Date(a.end_at)) return false;
  const today = now.toISOString().slice(0, 10);
  const lastDay = a.last_run ? new Date(a.last_run).toISOString().slice(0, 10) : null;
  const start = (a.hour ?? 9) * 60 + (a.minutes ?? 0);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (a.schedule === "once") return Boolean(a.run_at) && new Date(a.run_at) <= now && !a.last_run;
  if (a.schedule === "daily") {
    if (lastDay === today) return false;
    return nowMin >= start && nowMin < start + 360;
  }
  if (a.schedule === "weekly") {
    if (lastDay === today) return false;
    return now.getDay() === (a.day ?? 1) && nowMin >= start && nowMin < start + 360;
  }
  if (a.schedule === "custom_days") {
    if (lastDay === today) return false;
    const days = Array.isArray(a.days) ? a.days : [];
    if (!days.includes(now.getDay())) return false;
    return nowMin >= start && nowMin < start + 360;
  }
  return false;
}

// Automatizaciones disparadas por contenido nuevo (no por tiempo).
async function fetchNew(trigger, lastRun) {
  const since = lastRun ? new Date(lastRun).toISOString() : new Date().toISOString();
  let path = "";
  let map = (x) => x;
  if (trigger === "new_event") {
    path = `events?created_at=gt.${since}&select=id,name,description,price,date_activity&order=created_at.asc&limit=20`;
  } else if (trigger === "new_activity") {
    path = `site_activities?created_at=gt.${since}&select=id,name,description&order=created_at.asc&limit=20`;
  } else if (trigger === "new_gallery") {
    path = `site_gallery?created_at=gt.${since}&select=id,category,group_title,image&order=created_at.asc&limit=20`;
  } else if (trigger === "new_neighbor") {
    path = `world_neighbors?created_at=gt.${since}&select=id,name,city,country,message&order=created_at.asc&limit=20`;
  } else if (trigger === "new_poll") {
    path = `polls?created_at=gt.${since}&select=id,question,description&order=created_at.asc&limit=20`;
  } else if (trigger === "new_chat_message") {
    path = `chat_logs?created_at=gt.${since}&select=id,message,user_id&order=created_at.asc&limit=20`;
  } else if (trigger === "new_reservation") {
    path = `reserves?created_at=gt.${since}&select=id,event_id,user_id,events(name)&order=created_at.asc&limit=20`;
  } else if (trigger === "new_report") {
    path = `content_reports?created_at=gt.${since}&select=id,content_type,content_id,reason&order=created_at.asc&limit=20`;
  } else if (trigger === "new_lottery_offer") {
    path = `lottery_offers?created_at=gt.${since}&select=id,title,description&order=created_at.asc&limit=20`;
  } else if (trigger === "new_lottery_entry") {
    path = `lottery_entries?created_at=gt.${since}&select=id,offer_id,name,quantity&order=created_at.asc&limit=20`;
  } else {
    return [];
  }
  const r = await sb(path);
  const rows = await r.json();
  return Array.isArray(rows) ? rows : [];
}

function describeItems(trigger, items) {
  return items
    .map((x) => {
      if (trigger === "new_event")
        return `- Evento: ${x.name} (${x.date_activity ? new Date(x.date_activity).toLocaleString("es-ES") : ""})`;
      if (trigger === "new_activity") return `- Actividad: ${x.name}${x.description ? " — " + x.description : ""}`;
      if (trigger === "new_gallery") return `- Imagen: ${x.group_title || x.category || "galería"} (${x.image})`;
      if (trigger === "new_neighbor") return `- Vecino: ${x.name}${x.city ? " (" + x.city + ")" : ""}${x.message ? " — " + x.message : ""}`;
      if (trigger === "new_poll") return `- Encuesta: ${x.question}`;
      if (trigger === "new_chat_message") return `- Mensaje: ${x.message}`;
      if (trigger === "new_reservation") return `- Inscripción: ${x.events?.name || "evento"} (usuario ${x.user_id})`;
      if (trigger === "new_report") return `- Reporte: ${x.content_type || "contenido"} #${x.content_id || ""}${x.reason ? " — " + x.reason : ""}`;
      if (trigger === "new_lottery_offer") return `- Oferta de lotería: ${x.title}${x.description ? " — " + x.description : ""}`;
      if (trigger === "new_lottery_entry") return `- Participación: ${x.name || "alguien"} (${x.quantity || 1} número(s))`;
      return `- ${JSON.stringify(x)}`;
    })
    .join("\n");
}

async function runTriggeredAutomations() {
  const r = await sb("automations?kind=eq.custom&enabled=eq.true&trigger=not.is.null&select=*");
  const rows = await r.json();
  if (!Array.isArray(rows) || !rows.length) return;
  // Agrupa por trigger para no repetir consultas.
  const byTrigger = {};
  for (const a of rows) (byTrigger[a.trigger] ||= []).push(a);
  for (const [trigger, autos] of Object.entries(byTrigger)) {
    // Si alguna no tiene last_run, inicialízala y sáltala esta vez.
    const ready = [];
    for (const a of autos) {
      if (a.end_at && new Date() > new Date(a.end_at)) continue;
      if (!a.last_run) {
        await sb(`automations?key=eq.${a.key}`, { method: "PATCH", body: JSON.stringify({ last_run: new Date().toISOString() }) });
        continue;
      }
      ready.push(a);
    }
    if (!ready.length) continue;
    const lastRun = ready.reduce((m, a) => (!m || new Date(a.last_run) < new Date(m)) ? a.last_run : m, ready[0].last_run);
    // Usar el last_run más reciente para no reenviar.
    const since = ready.map((a) => a.last_run).sort().pop();
    const items = await fetchNew(trigger, since);
    if (!items.length) continue;
    const group = (a) => a?.config?.group !== false;
    for (const a of ready) {
      if (group(a)) {
        const context = describeItems(trigger, items);
        const res = await executeAutomation(a, { manual: false, context });
        if (res.status === "ok") {
          await sb(`automations?key=eq.${a.key}`, { method: "PATCH", body: JSON.stringify({ last_run: new Date().toISOString() }) });
          console.log(`Autom. disparada "${a.label}" (${trigger}) ejecutada (${a.channel})`);
        } else {
          console.error(`Autom. "${a.label}" (${trigger}):`, res.error);
        }
      } else {
        for (const item of items) {
          const context = describeItems(trigger, [item]);
          const res = await executeAutomation(a, { manual: false, context });
          if (res.status === "ok") {
            await sb(`automations?key=eq.${a.key}`, { method: "PATCH", body: JSON.stringify({ last_run: new Date().toISOString() }) });
            console.log(`Autom. disparada "${a.label}" (${trigger}) ejecutada (${a.channel})`);
          } else {
            console.error(`Autom. "${a.label}" (${trigger}):`, res.error);
          }
        }
      }
    }
  }
}

// Ejecuta las automatizaciones personalizadas (creadas en el panel).
async function runCustomAutomations() {
  const r = await sb("automations?kind=eq.custom&enabled=eq.true&select=*");
  const rows = await r.json();
  if (!Array.isArray(rows)) return;
  for (const a of rows) {
    if (!shouldRunNow(a)) continue;
    const res = await executeAutomation(a, { manual: false });
    if (res.status === "ok") {
      await sb(`automations?key=eq.${a.key}`, {
        method: "PATCH",
        body: JSON.stringify({ last_run: new Date().toISOString() }),
      });
      console.log(`Autom. personalizada "${a.label}" ejecutada (${a.channel})`);
    } else {
      console.error(`Autom. "${a.label}":`, res.error);
    }
  }
}

// Copia de seguridad semanal de la base de datos a R2.
async function runDatabaseBackup() {
  const a = (await automations()).db_backup;
  if (!a || !a.enabled) return;
  const day = a?.day ?? 0;
  const hour0 = a?.hour ?? 4;
  const now = new Date();
  if (a.end_at && now > new Date(a.end_at)) return false;
  const today = now.toISOString().slice(0, 10);
  if (readDayState(DB_BACKUP_STATE) === today) return;
  if (now.getDay() !== day || now.getHours() < hour0 || now.getHours() >= hour0 + 6) return;
  try {
    const { key, bytes } = await backupDatabase();
    writeDayState(DB_BACKUP_STATE, today);
    await markRun("db_backup");
    console.log(`Copia de seguridad: ${key} (${Math.round(bytes / 1024)} KB)`);
  } catch (e) {
    console.error("Copia de seguridad:", e.message);
    await sendAlert(`🔴 Copia de seguridad de la base de datos fallida: ${escapeAlert(e.message)}`, {
      key: "db-backup",
      repeatHours: 24,
    });
  }
}

// Aviso al grupo X minutos antes de cada evento (mensaje con IA).
async function runEventReminders() {
  const a = (await automations()).event_reminder;
  if (!a || !a.enabled) return;
  if (!(await groupNotifyEnabled())) return;
  const minutes = a?.minutes ?? 10;
  const now = new Date();
  const from = now.toISOString();
  const to = new Date(now.getTime() + minutes * 60000).toISOString();
  const r = await sb(
    `events?whatsapp_reminded=eq.false&date_activity=gte.${from}&date_activity=lte.${to}` +
      `&select=id,name,date_activity&limit=20`,
  );
  const events = await r.json();
  let sent = 0;
  for (const ev of Array.isArray(events) ? events : []) {
    const when = new Date(ev.date_activity).toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" });
    let text;
    try {
      text = await generateText(
        `El evento "${ev.name}" empieza hoy a las ${when} (en unos ${minutes} minutos). Escribe un aviso breve, ` +
          "cercano y en español para el grupo de WhatsApp del pueblo, animando a la gente a ir.",
      );
    } catch {
      text = `⏰ ¡Va a empezar "${ev.name}" a las ${when}! Nos vemos allí.`;
    }
    const ok = await notifyGroup(text, a.target);
    if (ok) {
      await sb(`events?id=eq.${ev.id}`, { method: "PATCH", body: JSON.stringify({ whatsapp_reminded: true }) });
      sent++;
      console.log(`Aviso de evento ${ev.id} "${ev.name}" enviado al grupo`);
    }
  }
  await markRun("event_reminder");
}

// Vigila los servicios y avisa por Telegram en los cambios arriba/abajo.
// También hace un ping externo opcional (dead man's switch).
async function checkHealth() {
  if (HEALTHCHECK_URL) fetch(HEALTHCHECK_URL, { signal: AbortSignal.timeout(5000) }).catch(() => {});
  let prev = {};
  try {
    prev = JSON.parse(readFileSync(HEALTH_STATE, "utf8"));
  } catch {
    /* primer arranque */
  }
  const next = {};
  const changes = [];
  for (const c of HEALTH_CHECKS) {
    let up = false;
    try {
      const r = await fetch(c.url, { signal: AbortSignal.timeout(5000) });
      up = r.status < 500;
    } catch {
      up = false;
    }
    next[c.key] = up;
    if (prev[c.key] === true && !up) changes.push(`🔴 <b>${c.label}</b> no responde.`);
    else if (prev[c.key] === false && up) changes.push(`🟢 <b>${c.label}</b> se ha recuperado.`);
  }
  // Servicios systemd caídos (un proceso puede estar "active" pero la app, no).
  for (const unit of HEALTH_UNITS) {
    let up = false;
    try {
      const { stdout } = await execFileAsync("systemctl", ["is-active", unit], { timeout: 5000 });
      up = String(stdout).trim() === "active";
    } catch {
      up = false;
    }
    const k = `unit-${unit}`;
    next[k] = up;
    if (prev[k] === true && !up) changes.push(`🔴 Servicio <b>${unit}</b> no está activo.`);
    else if (prev[k] === false && up) changes.push(`🟢 Servicio <b>${unit}</b> activo de nuevo.`);
  }
  writeJson(HEALTH_STATE, next);
  if (changes.length) await sendAlert(`⚠️ <b>Estado del sistema</b>\n${changes.join("\n")}`);
}

// La sesión de OpenWA caduca y hay que volver a vincular el número a mano.
// Avisa en cuanto deja de estar READY y recuerda cada WA_REMINDER_HOURS horas.
async function checkWhatsappSession() {
  let status = "UNKNOWN";
  let detail = "";
  try {
    if (!waConfigured) status = "SIN CONFIGURAR";
    else status = String((await waStatus())?.status || "UNKNOWN").toUpperCase();
  } catch (e) {
    status = "ERROR";
    detail = e.message;
  }
  // 'ready' no basta: si el gateway lleva horas sin entregar mensajes, la
  // vinculación puede haberse perdido (LOGOUT) y los envíos/recibos están parados.
  if (status === "READY") {
    const lastAt = Number(readJson(WA_WEBHOOK_STATE).at || 0);
    const hora = Number(new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", hour12: false }).format(new Date()));
    if (lastAt && hora >= 8 && hora < 23 && Date.now() - lastAt > WA_STALE_HOURS * 3600000) {
      status = "SIN ACTIVIDAD";
      detail = `el último mensaje llegó hace ${Math.round((Date.now() - lastAt) / 3600000)} h`;
    }
  }
  const { next, action } = evaluateWaSession(readJson(WA_STATE), {
    status,
    reminderHours: WA_REMINDER_HOURS,
  });

  if (action === "down") {
    await sendAlert(
      `🔴 <b>WhatsApp desconectado (OpenWA)</b>\n` +
        `Estado: <code>${escapeAlert(status)}</code>${detail ? ` — ${escapeAlert(detail)}` : ""}\n\n` +
        `Los avisos por WhatsApp y la recepción de mensajes están <b>parados</b> hasta volver a vincular el número.\n` +
        `Para reconectar: pide un código de emparejamiento en OpenWA (ver <code>deploy/openwa/README.md</code>) y vincúlalo en el móvil: ` +
        `WhatsApp → Ajustes → Dispositivos vinculados → Vincular con el número de teléfono.\n\n` +
        `Te lo recordaré cada ${WA_REMINDER_HOURS} h hasta que esté conectado.`,
    );
  } else if (action === "up") {
    await sendAlert("🟢 <b>WhatsApp reconectado</b>\nLa sesión de OpenWA vuelve a estar activa (READY). Los envíos y la recepción funcionan de nuevo.");
  }
  writeJson(WA_STATE, next);
}

// Avisa por correo y push a quien está en lista de espera cuando se libera plaza.
async function notifyWaitlist() {
  const r = await sb(
    `event_waitlist?notified=eq.false&select=id,event_id,user_id,created_at,events(id,name,date_activity,capacity)&order=created_at.asc&limit=100`,
  );
  const rows = await r.json();
  if (!Array.isArray(rows) || rows.length === 0) return;

  const byEvent = {};
  for (const w of rows) {
    if (!w.events || w.events.capacity == null) continue;
    (byEvent[w.event_id] ||= { ev: w.events, entries: [] }).entries.push(w);
  }

  for (const { ev, entries } of Object.values(byEvent)) {
    const cr = await sb(`reserves?event_id=eq.${ev.id}&select=id`);
    const count = (await cr.json()).length;
    let free = ev.capacity - count;
    if (free <= 0) continue;
    const fecha = new Date(ev.date_activity).toLocaleString("es-ES", { timeZone: "Europe/Madrid", dateStyle: "long", timeStyle: "short" });
    for (const w of entries) {
      if (free <= 0) break;
      try {
        const sr = await sb(`newsletter_subscriptions?user_id=eq.${w.user_id}&select=email`);
        const [sub] = await sr.json();
        if (sub?.email) {
          await sendTo(
            [sub.email],
            `¡Se ha liberado una plaza en "${ev.name}"!`,
            wrap(`<h2 style="margin:0 0 8px">Se ha liberado una plaza</h2>
              <p>Estabas en la <b>lista de espera</b> de <b>${ev.name}</b> (${fecha}) y se ha liberado una plaza.</p>
              <p><a href="${SITE_URL}/eventos/${ev.id}">Apúntate cuanto antes</a></p>`),
          );
        }
        if (pushEnabled) {
          const pr = await sb(`push_subscriptions?user_id=eq.${w.user_id}&select=user_id,subscription`);
          const pushRows = await pr.json();
          if (Array.isArray(pushRows) && pushRows.length) {
            await sendPush(pushRows, {
              title: `Plaza libre: ${ev.name}`,
              body: "Se ha liberado una plaza. ¡Apúntate!",
              url: `${SITE_URL}/eventos/${ev.id}`,
            });
          }
        }
        await sb(`event_waitlist?id=eq.${w.id}`, { method: "PATCH", body: JSON.stringify({ notified: true }) });
        free--;
        console.log(`Lista de espera: avisado ${w.user_id} de "${ev.name}"`);
      } catch (e) {
        console.error("Lista de espera:", e.message);
      }
    }
  }
}

async function main() {
  await syncLastRuns();
  await notifyWaitlist();
  await checkHealth();
  await checkWhatsappSession();
  await cleanupChatLogs();
  await processEmailQueue();
  await processWhatsappQueue();
  await cleanupExpiredEvents();
  await cleanupExpiredLotteries();
  await notifyLotteryRemovals();
  await publishScheduledPosts();
  await runTriggeredAutomations();
  await runCustomAutomations();
  const subs = await getSubscribers();
  const pushSubs = await getPushSubs();
  if (subs.length === 0 && pushSubs.length === 0 && !(await groupNotifyEnabled())) {
    console.log("Sin suscriptores activos");
    return;
  }
  await notifyNewEvents(subs, pushSubs);
  await notifyNewActivities(subs);
  await notifyNewGallery(subs);
  await sendReminders(subs, pushSubs);
  console.log("Avisos procesados");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
