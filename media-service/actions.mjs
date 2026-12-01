// ============================================================
// Acciones especializadas reutilizables (plantillas de automatización).
// Cada automatización con `action_type` se ejecuta aquí en lugar del flujo
// genérico de texto/canal. Devuelve { status, text?, image?, error? }.
// ============================================================
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  sb,
  mailer,
  MAIL_USER,
  PUBLIC_URL,
} from "./core.mjs";
import { waSendText, waSendPost, waSendPostToGroup } from "./whatsapp.js";
import { publishToFacebook, publishToInstagram, generateText, generateImageCaption, generateSocialCaption } from "./social-publish.mjs";
import { sendTelegram } from "./telegram.mjs";
import { backupDatabase } from "./backup-db.mjs";
import { buildSocialReport, renderSocialReportHtml } from "./social-report.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const WEATHER_STATE = join(HERE, ".daily-weather");
const SOCIAL_REPORT_STATE = join(HERE, ".social-report");
const SOCIAL_AUTOPUBLISH_STATE = join(HERE, ".social-autopublish");
const LOTTERY_DIGEST_STATE = join(HERE, ".lottery-digest");

function readDayState(file) {
  try { return readFileSync(file, "utf8").trim(); } catch { return ""; }
}
function writeDayState(file, date) {
  try { writeFileSync(file, date, "utf8"); } catch { /* ignore */ }
}

const CIRIA_LAT = 41.6179, CIRIA_LON = -1.9667;
const TZ = "Europe/Madrid";
const WEATHER_SUGGESTION_STATE = join(HERE, ".daily-weather-suggestion");

const DAILY_SUGGESTIONS = [
  "¿Sabías que en 1752 Ciria tenía 4.535 ovejas? Puedes verlo en Archivos históricos.",
  "Hoy puedes echar un vistazo a la galería: fotos antiguas, calles, paisajes y fiestas.",
  "¿Conoces el castillo de Don Álvaro de Luna? Está en Lugares destacados.",
  "Si te apetece caminar, mira las rutas de «Qué hacer en Ciria».",
  "Consulta el calendario para no perderte los próximos eventos y fiestas.",
  "¿Has probado el quiz? Cada día puedes mejorar tu clasificación.",
  "Visita Archivos históricos: Catastro de Ensenada, Madoz, cartografía y manuscritos.",
  "En Comunidad tienes los grupos de WhatsApp del pueblo y las redes sociales.",
  "Descubre la gastronomía de Ciria: setas de cardo, torrezno, cordero y queso de cabra.",
  "Mira el mapa interactivo y prepara tu próxima visita al pueblo.",
  "La imagen del día te acerca a un rincón de Ciria.",
  "Consulta las encuestas del pueblo y participa con tu voto.",
  "¿Sabías que la iglesia de Santa María la Mayor es tardogótica?",
  "Puedes escuchar la historia de Ciria con «Leer en voz alta».",
  "Los lugares destacados y el mapa te ayudan a organizar la visita.",
  "¿Ya conoces el índice onomástico de los documentos históricos?",
];

export function madridDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function madridHour(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    hour12: false,
  }).formatToParts(date);
  return Number(parts.find((p) => p.type === "hour")?.value || 0);
}

export function madridWeekday(date = new Date()) {
  return new Intl.DateTimeFormat("es-ES", { timeZone: TZ, weekday: "long" })
    .format(date)
    .toLowerCase();
}

export function madridDateLabel(date = new Date()) {
  return date
    .toLocaleDateString("es-ES", {
      timeZone: TZ,
      weekday: "long",
      day: "numeric",
      month: "long",
    })
    .replace(/,\s*/, " ");
}

export function madridTimeLabel(date) {
  return date.toLocaleTimeString("es-ES", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function addDaysToKey(key, days) {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weatherDayLine(day, index, label) {
  if (!day?.time?.[index]) return null;
  const [desc] = WMO[day.weather_code[index]] || ["—"];
  const tmax = Math.round(day.temperature_2m_max[index]);
  const tmin = Math.round(day.temperature_2m_min[index]);
  const rain = day.precipitation_probability_max?.[index];
  const wind = Math.round(day.wind_speed_10m_max?.[index] ?? 0);
  let line = `${label}: ${desc.toLowerCase()}, entre ${tmin}° y ${tmax}°`;
  if (typeof rain === "number" && rain >= 20) line += `, ${rain}% de lluvia`;
  if (wind >= 30) line += `, viento de hasta ${wind} km/h`;
  return `${line}.`;
}

function nextSuggestion() {
  let count = 0;
  try {
    count = Number(readFileSync(WEATHER_SUGGESTION_STATE, "utf8")) || 0;
  } catch {
    count = 0;
  }
  const index = count % DAILY_SUGGESTIONS.length;
  try {
    writeFileSync(WEATHER_SUGGESTION_STATE, String(count + 1), "utf8");
  } catch {
    /* ignore */
  }
  return DAILY_SUGGESTIONS[index];
}

export function eventRelativeLabel(eventDate, now) {
  const diff = Math.round(
    (Date.parse(`${madridDateKey(eventDate)}T00:00:00Z`) -
      Date.parse(`${madridDateKey(now)}T00:00:00Z`)) /
      86400000,
  );
  if (diff === 0) return "hoy";
  if (diff === 1) return "mañana";
  return `el ${eventDate.toLocaleDateString("es-ES", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
  })}`;
}
export function buildDailyWeatherMessage({ day, now = new Date(), next = null, suggestion = "" }) {
  if (!day?.time?.length) return "";
  const [desc, icon] = WMO[day.weather_code[0]] || ["—", "🌡️"];
  const tmax = Math.round(day.temperature_2m_max[0]);
  const tmin = Math.round(day.temperature_2m_min[0]);
  const rain = day.precipitation_probability_max?.[0];
  const wind = Math.round(day.wind_speed_10m_max?.[0] ?? 0);
  const fecha = madridDateLabel(now);
  const today = madridDateKey(now);

  let temps = `Temperaturas entre ${tmin}° y ${tmax}°`;
  if (typeof rain === "number" && rain >= 20) temps += `, con un ${rain}% de probabilidad de lluvia`;
  if (wind >= 30) temps += `, con viento fuerte de hasta ${wind} km/h`;
  temps += ".";

  const lines = [
    `${icon} ¡Buenos días, Ciria! Hoy, ${fecha}: ${desc.toLowerCase()}.`,
    temps,
  ];

  if (madridWeekday(now) === "viernes") {
    const saturday = addDaysToKey(today, 1);
    const sunday = addDaysToKey(today, 2);
    const weekend = [
      weatherDayLine(day, day.time.indexOf(saturday), "Sábado"),
      weatherDayLine(day, day.time.indexOf(sunday), "Domingo"),
    ].filter(Boolean);
    if (weekend.length) lines.push("", "🌤️ Fin de semana:", ...weekend);
  }

  let nextText = "No hay eventos próximos.";
  if (next?.date_activity) {
    const eventDate = new Date(next.date_activity);
    nextText = `Próximo evento: ${eventRelativeLabel(eventDate, now)}, a las ${madridTimeLabel(eventDate)} — ${next.name}.`;
  }
  lines.push("", `📅 ${nextText}`);
  if (suggestion) lines.push("", `💡 Hoy te sugerimos: ${suggestion}`);
  lines.push("", "Entra en www.villadeciria.com para ver más.");
  return lines.join("\n");
}

const WMO = {
  0: ["Despejado", "☀️"], 1: ["Mayormente despejado", "🌤️"], 2: ["Parcialmente nublado", "⛅"],
  3: ["Nublado", "☁️"], 45: ["Niebla", "🌫️"], 48: ["Niebla", "🌫️"],
  51: ["Llovizna", "🌦️"], 53: ["Llovizna", "🌦️"], 55: ["Llovizna", "🌦️"],
  61: ["Lluvia", "🌧️"], 63: ["Lluvia", "🌧️"], 65: ["Lluvia", "🌧️"],
  71: ["Nieve", "🌨️"], 73: ["Nieve", "🌨️"], 75: ["Nieve", "🌨️"],
  80: ["Chubascos", "🌦️"], 81: ["Chubascos", "🌦️"], 82: ["Chubascos", "🌦️"],
  95: ["Tormenta", "⛈️"], 96: ["Tormenta", "⛈️"], 99: ["Tormenta", "⛈️"],
};

const money = (n) => Number(n || 0).toFixed(2);

export async function sendActionMessage(a, text, image = null) {
  const channel = a.channel;
  const target = a.target || null;
  if (channel === "whatsapp") {
    if (target) await waSendPost(target, text, image || undefined);
    else await waSendPostToGroup(text, image || undefined);
  } else if (channel === "facebook") {
    await publishToFacebook(text, image || undefined);
  } else if (channel === "instagram") {
    await publishToInstagram(text, image || undefined);
  } else if (channel === "email") {
    if (!mailer) throw new Error("correo no configurado");
    const recCfg = Array.isArray(a.config?.recipients) && a.config.recipients.length ? a.config.recipients : null;
    const isEmail = (v) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && !v.endsWith("@c.us") && !v.endsWith("@g.us");
    let to = isEmail(target) ? target : MAIL_USER;
    if (recCfg) {
      const set = new Set();
      if (recCfg.includes("admin") && MAIL_USER) set.add(MAIL_USER);
      if (recCfg.includes("all")) {
        const r = await sb("newsletter_subscriptions?enabled=eq.true&select=email");
        const rows = await r.json();
        (Array.isArray(rows) ? rows : []).forEach((x) => x.email && set.add(x.email));
      }
      if (recCfg.includes("custom") && a.config?.custom_email) set.add(a.config.custom_email);
      if (set.size) to = [...set].join(",");
    }
    await mailer.sendMail({ from: `Villa de Ciria <${MAIL_USER}>`, to, subject: a.label || "Villa de Ciria", html: `<div style="font-family:sans-serif">${String(text).replace(/\n/g, "<br>")}</div>` });
  } else {
    throw new Error("canal no válido");
  }
}

function channelsOf(a) {
  if (Array.isArray(a.channels) && a.channels.length) return a.channels;
  return a.channel ? [a.channel] : [];
}

export async function sendToChannels(a, text, image = null) {
  for (const ch of channelsOf(a)) {
    await sendActionMessage({ ...a, channel: ch }, text, image);
  }
}

export const ACTIONS = {
  weather: { label: "Saludo diario + tiempo", description: "Envía un buenos días con la previsión del tiempo." },
  backup: { label: "Copia de seguridad", description: "Realiza una copia de seguridad de la base de datos." },
  lottery_digest: { label: "Resumen diario de lotería", description: "Envía a cada organizador las nuevas solicitudes de su oferta." },
  social_report: { label: "Informe semanal de redes", description: "Envía por correo el informe de métricas de redes." },
  auto_publish: { label: "Publicación diaria en redes", description: "Publica automáticamente una foto de la galería en redes." },
  event_reminder: { label: "Aviso de evento próximo", description: "Avisa al grupo X minutos antes de cada evento." },
  event_inscritos: { label: "Resumen de inscritos", description: "Envía al organizador y al admin la lista de inscritos antes del evento." },
};

export async function runAction(a, { manual = false, context = null } = {}) {
  const result = { status: "ok", text: null, image: a.image_url || null, error: null };
  try {
    if (a.end_at && new Date() > new Date(a.end_at)) return { status: "skipped", text: null, image: null, error: "fuera de fecha" };

    if (a.action_type === "weather") {
      const now = new Date();
      const today = madridDateKey(now);
      if (readDayState(WEATHER_STATE) === today) return { status: "skipped", text: null, image: null, error: "ya enviado hoy" };
      const hour0 = a.hour ?? 8;
      const hour = madridHour(now);
      if (hour < hour0 || hour >= hour0 + 4) return { status: "skipped", text: null, image: null, error: "fuera de ventana horaria" };

      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${CIRIA_LAT}&longitude=${CIRIA_LON}` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max` +
        `&timezone=Europe%2FMadrid&forecast_days=4`;
      const r = await fetch(url);
      const d = await r.json();
      const day = d?.daily;
      if (!day?.time?.length) throw new Error("sin datos de previsión");

      const r2 = await sb(
        `events?date_activity=gte.${encodeURIComponent(now.toISOString())}&order=date_activity.asc&limit=1&select=name,date_activity`,
      );
      const evs = await r2.json();
      const next = Array.isArray(evs) && evs.length ? evs[0] : null;

      const text = buildDailyWeatherMessage({ day, now, next, suggestion: nextSuggestion() });
      result.text = text;
      await sendToChannels(a, text, a.image_url || null);
      writeDayState(WEATHER_STATE, today);
      console.log("Acción weather ejecutada");
      return result;
    }

    if (a.action_type === "backup") {
      const { key, bytes } = await backupDatabase();
      const info = `Backup: ${key} (${Math.round(bytes / 1024)} KB)`;
      let text;
      if (a.content_mode === "ai") text = await generateText(`${a.prompt || a.label}\n\n${info}`, "message");
      else text = a.text || info;
      result.text = text;
      await sendToChannels(a, text, a.image_url || null);
      return result;
    }

    if (a.action_type === "social_report") {
      const day0 = a.day ?? 0;
      const hour0 = a.hour ?? 8;
      const now = new Date();
      if (now.getDay() !== day0) return { status: "skipped", text: null, image: null, error: "no es el día" };
      if (now.getHours() < hour0) return { status: "skipped", text: null, image: null, error: "fuera de hora" };
      if (readDayState(SOCIAL_REPORT_STATE) === now.toISOString().slice(0, 10)) return { status: "skipped", text: null, image: null, error: "ya enviado hoy" };
      const report = await buildSocialReport();
      const html = renderSocialReportHtml(report);
      const to = a.target || MAIL_USER;
      await mailer.sendMail({ from: `Villa de Ciria <${MAIL_USER}>`, to, subject: a.label || "Informe de redes — Villa de Ciria", html });
      writeDayState(SOCIAL_REPORT_STATE, now.toISOString().slice(0, 10));
      result.text = "Informe de redes enviado";
      return result;
    }

    if (a.action_type === "auto_publish") {
      const cfg = a.config || {};
      const networks = Array.isArray(cfg.networks) && cfg.networks.length ? cfg.networks : ["facebook", "instagram"];
      const start = (a.hour ?? 9) * 60 + (a.minutes ?? 0);
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      if (readDayState(SOCIAL_AUTOPUBLISH_STATE) === today) return { status: "skipped", text: null, image: null, error: "ya publicado hoy" };
      const nowMin = now.getHours() * 60 + now.getMinutes();
      if (nowMin < start || nowMin >= start + 360) return { status: "skipped", text: null, image: null, error: "fuera de ventana horaria" };
      const image = cfg.image === "url" && cfg.image_url ? cfg.image_url : await (async () => {
        const r = await sb("site_gallery?select=image&limit=500");
        const rows = await r.json();
        const imgs = (Array.isArray(rows) ? rows : []).filter((x) => x.image);
        if (!imgs.length) return null;
        return imgs[Math.floor(Math.random() * imgs.length)].image;
      })();
      if (!image) throw new Error("sin imágenes en la galería");
      const caption = cfg.image === "url" && cfg.image_url
        ? await generateSocialCaption(a.label || "Villa de Ciria", "Foto del pueblo de Ciria para redes sociales").catch(() => null)
        : await generateImageCaption(image).catch(() => generateSocialCaption("Villa de Ciria", "Foto del pueblo de Ciria para redes sociales"));
      const finalCaption = caption || (a.text || "");
      const res = {};
      if (networks.includes("facebook")) {
        try { res.facebook = await publishToFacebook(finalCaption, image); } catch (e) { res.facebook = `error: ${e.message}`; }
      }
      if (networks.includes("instagram")) {
        try { res.instagram = await publishToInstagram(finalCaption, image); } catch (e) { res.instagram = `error: ${e.message}`; }
      }
      for (const net of networks) {
        const val = res[net];
        const ok = typeof val === "string" && !val.startsWith("error");
        await sb("social_posts", {
          method: "POST",
          body: JSON.stringify({
            network: net,
            body: finalCaption,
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
      const failed = networks.filter((n) => typeof res[n] === "string" && res[n].startsWith("error"));
      if (failed.length) await sendTelegram(`🔴 Auto-publicación diaria falló en ${failed.join(", ")}:\n${failed.map((n) => res[n]).join("\n")}`);
      result.text = `Auto-publicación (${networks.join(", ")}): ${JSON.stringify(res)}`;
      result.image = image;
      return result;
    }

    if (a.action_type === "lottery_digest") {
      const hour0 = a.hour ?? 20;
      const now = new Date();
      if (now.getHours() < hour0) return { status: "skipped", text: null, image: null, error: "fuera de hora" };
      if (readDayState(LOTTERY_DIGEST_STATE) === now.toISOString().slice(0, 10)) return { status: "skipped", text: null, image: null, error: "ya enviado hoy" };
      const r = await sb(`lottery_entries?notified=eq.false&select=id,offer_id,name,reference,quantity,amount,paid,lottery_offers(title,user_id,contact_email),payment_methods(name)&order=created_at.asc&limit=500`);
      const entries = await r.json();
      if (!Array.isArray(entries) || entries.length === 0) {
        writeDayState(LOTTERY_DIGEST_STATE, now.toISOString().slice(0, 10));
        return { status: "skipped", text: null, image: null, error: "sin solicitudes nuevas" };
      }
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
        (Array.isArray(rows) ? rows : []).forEach((s) => { if (s.email) emailByUser[s.user_id] = s.email; });
      }
      for (const offer of Object.values(offers)) {
        const recCfg = Array.isArray(a.config?.recipients) && a.config.recipients.length ? a.config.recipients : ["organizer"];
        const recipientSet = new Set();
        if (recCfg.includes("organizer")) {
          const em = offer.contact_email || emailByUser[offer.user_id];
          if (em) recipientSet.add(em);
        }
        if (recCfg.includes("admin") && MAIL_USER) recipientSet.add(MAIL_USER);
        if (recCfg.includes("all")) {
          const rr = await sb("newsletter_subscriptions?enabled=eq.true&select=email");
          const rows = await rr.json();
          (Array.isArray(rows) ? rows : []).forEach((x) => x.email && recipientSet.add(x.email));
        }
        if (recCfg.includes("custom") && a.config?.custom_email) recipientSet.add(a.config.custom_email);
        const toList = [...recipientSet];
        if (!toList.length) continue;
        const to = toList.join(",");
        const totalBoletos = offer.items.reduce((n, e) => n + (e.quantity || 0), 0);
        const totalImporte = offer.items.reduce((n, e) => n + Number(e.amount || 0), 0);
        const rows = offer.items.map((e) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee">${e.name}${e.reference ? ` <span style="color:#888">(${e.reference})</span>` : ""}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:center">${e.quantity}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${money(e.amount)} €</td><td style="padding:6px 8px;border-bottom:1px solid #eee">${e.paid ? "Pagado" : "Pendiente"}${e.payment_methods?.name ? ` (${e.payment_methods.name})` : ""}</td></tr>`).join("");
        const html = `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937"><h2 style="margin:0 0 8px">Nuevas solicitudes de tu lotería</h2><p><b>${offer.title}</b></p><table style="border-collapse:collapse;width:100%;font-size:14px"><thead><tr><th style="text-align:left;padding:6px 8px;border-bottom:2px solid #ddd">Comprador</th><th style="padding:6px 8px;border-bottom:2px solid #ddd">Boletos</th><th style="text-align:right;padding:6px 8px;border-bottom:2px solid #ddd">Importe</th><th style="text-align:left;padding:6px 8px;border-bottom:2px solid #ddd">Pago</th></tr></thead><tbody>${rows}</tbody></table><p style="margin-top:12px">Total: <b>${totalBoletos}</b> boleto(s) · <b>${money(totalImporte)} €</b></p><p><a href="${PUBLIC_URL}/loteria" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Ver la oferta</a></p></div>`;
        await mailer.sendMail({ from: `Villa de Ciria <${MAIL_USER}>`, to, subject: `Solicitudes de lotería: ${offer.title}`, html });
        await sb(`lottery_entries?id=in.(${offer.items.map((e) => e.id).join(",")})`, { method: "PATCH", body: JSON.stringify({ notified: true }) });
      }
      writeDayState(LOTTERY_DIGEST_STATE, now.toISOString().slice(0, 10));
      result.text = "Resumen de lotería enviado";
      return result;
    }

    if (a.action_type === "event_reminder") {
      if (!channelsOf(a).length) return { status: "skipped", text: null, image: null, error: "sin canal" };
      if (!(await (async () => { const rr = await sb("automations?select=key,enabled&key=eq.whatsapp_notify_group"); const rows = await rr.json(); return Array.isArray(rows) && rows.length ? rows[0].enabled : true; })())) {
        // no-op
      }
      const minutes = a.minutes ?? 10;
      const now = new Date();
      const from = now.toISOString();
      const to = new Date(now.getTime() + minutes * 60000).toISOString();
      const r = await sb(`events?whatsapp_reminded=eq.false&date_activity=gte.${from}&date_activity=lte.${to}&select=id,name,date_activity&limit=20`);
      const events = await r.json();
      let sent = 0;
      for (const ev of Array.isArray(events) ? events : []) {
        const when = new Date(ev.date_activity).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
        let text;
        try {
          text = await generateText(`El evento "${ev.name}" empieza hoy a las ${when} (en unos ${minutes} minutos). Escribe un aviso breve, cercano y en español para el grupo de WhatsApp del pueblo, animando a la gente a ir.`, "message");
        } catch {
          text = `⏰ ¡Va a empezar "${ev.name}" a las ${when}! Nos vemos allí.`;
        }
        await sendToChannels(a, text, a.image_url || undefined);
        await sb(`events?id=eq.${ev.id}`, { method: "PATCH", body: JSON.stringify({ whatsapp_reminded: true }) });
        sent++;
      }
      result.text = `Avisos de evento: ${sent} enviados`;
      return result;
    }

    if (a.action_type === "event_inscritos") {
      const minutes = a.minutes ?? 1440; // por defecto 24h antes
      const now = new Date();
      const to = new Date(now.getTime() + minutes * 60000).toISOString();
      const r = await sb(`events?inscritos_summary_sent=eq.false&date_activity=gte.${now.toISOString()}&date_activity=lte.${to}&select=id,name,date_activity,user_create_id&limit=20`);
      const events = await r.json();
      let sent = 0;
      for (const ev of Array.isArray(events) ? events : []) {
        const rr = await sb(`reserves?event_id=eq.${ev.id}&select=user_id,profiles(name,surname)&limit=200`);
        const reserves = await rr.json();
        const list = (Array.isArray(reserves) ? reserves : []).map((x) => `${x.profiles?.name || ""} ${x.profiles?.surname || ""}`.trim()).filter(Boolean);
        const fecha = new Date(ev.date_activity).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" });
        const organizerEmail = null;
        // obtener email del creador
        const recCfg = Array.isArray(a.config?.recipients) && a.config.recipients.length ? a.config.recipients : ["organizer", "admin"];
        const recipientSet = new Set();
        if (recCfg.includes("organizer") && ev.user_create_id) {
          const pr = await sb(`profiles?id=eq.${ev.user_create_id}&select=email`);
          const profs = await pr.json();
          const prof = Array.isArray(profs) ? profs[0] : null;
          if (prof?.email) recipientSet.add(prof.email);
        }
        if (recCfg.includes("admin") && MAIL_USER) recipientSet.add(MAIL_USER);
        if (recCfg.includes("all")) {
          const rr = await sb("newsletter_subscriptions?enabled=eq.true&select=email");
          const rows = await rr.json();
          (Array.isArray(rows) ? rows : []).forEach((x) => x.email && recipientSet.add(x.email));
        }
        if (recCfg.includes("custom") && a.config?.custom_email) recipientSet.add(a.config.custom_email);
        const recipients = [...recipientSet];
        if (!recipients.length) { console.log(`Resumen de inscritos evento ${ev.id}: sin destinatarios`); continue; }
        const html = `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937"><h2 style="margin:0 0 8px">Resumen de inscritos: ${ev.name}</h2><p><b>Fecha:</b> ${fecha}</p><p><b>Inscritos (${list.length}):</b></p><ul>${list.map((n) => `<li>${n}</li>`).join("") || "<li>Sin inscritos</li>"}</ul><p><a href="${PUBLIC_URL}/eventos/${ev.id}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Ver evento</a></p></div>`;
        await mailer.sendMail({ from: `Villa de Ciria <${MAIL_USER}>`, to: recipients.join(","), subject: `Resumen de inscritos: ${ev.name}`, html });
        await sb(`events?id=eq.${ev.id}`, { method: "PATCH", body: JSON.stringify({ inscritos_summary_sent: true }) });
        sent++;
        console.log(`Resumen de inscritos evento ${ev.id}: ${list.length} inscritos, enviado`);
      }
      result.text = `Resúmenes de inscritos: ${sent} enviados`;
      return result;
    }

    // Acción genérica (texto/IA/canal) para acciones no especializadas.
    if (a.content_mode === "ai") {
      const prompt = a.prompt || a.label || "";
      const fullPrompt = context ? `${prompt}\n\nContexto:\n${context}` : prompt;
      result.text = await generateText(fullPrompt, a.channel === "facebook" || a.channel === "instagram" ? "social" : "message");
    } else {
      result.text = a.text || "";
    }
    if (result.text) await sendToChannels(a, result.text, a.image_url || null);
    return result;
  } catch (e) {
    result.status = "error";
    result.error = e.message;
    return result;
  }
}
