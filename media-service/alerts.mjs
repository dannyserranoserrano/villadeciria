// ============================================================
// Avisos de incidencias por Telegram con un BOT EXCLUSIVO.
// No sustituye a telegram.mjs (bot de operaciones): este módulo
// solo avisa de fallos de la web, servicios y WhatsApp.
//
// Variables en media-service/.env:
//   ALERT_TELEGRAM_BOT_TOKEN  token del bot nuevo (BotFather)
//   ALERT_TELEGRAM_CHAT_ID    chat que recibe los avisos (por defecto,
//                             el TELEGRAM_CHAT_ID del bot de operaciones)
// ============================================================
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const { ALERT_TELEGRAM_BOT_TOKEN, ALERT_TELEGRAM_CHAT_ID, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;

const CHAT_ID = ALERT_TELEGRAM_CHAT_ID || TELEGRAM_CHAT_ID;
// Mientras no se configure el bot nuevo se usa el de operaciones, para no
// dejar de avisar; el journal avisa de este modo temporal.
const TOKEN = ALERT_TELEGRAM_BOT_TOKEN || TELEGRAM_BOT_TOKEN;
export const alertsConfigured = Boolean(TOKEN && CHAT_ID);
export const usingFallbackBot = Boolean(!ALERT_TELEGRAM_BOT_TOKEN && TOKEN);
if (usingFallbackBot) {
  console.warn("Avisos: usando el bot de operaciones hasta configurar ALERT_TELEGRAM_BOT_TOKEN");
}

const STATE = join(dirname(fileURLToPath(import.meta.url)), ".alert-state.json");

function readState() {
  try {
    return JSON.parse(readFileSync(STATE, "utf8"));
  } catch {
    return {};
  }
}

function writeState(state) {
  try {
    writeFileSync(STATE, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

export const escapeAlert = (value) =>
  String(value ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

/**
 * Envía un aviso por el bot de incidencias.
 * @param {string} text texto con formato Telegram HTML
 * @param {{key?: string, repeatHours?: number}} opts si se indican, evita
 *        repetir el mismo aviso (key) antes de repeatHours horas.
 */
export async function sendAlert(text, { key = null, repeatHours = 0 } = {}) {
  if (!alertsConfigured) {
    console.warn("Aviso no enviado: falta ALERT_TELEGRAM_BOT_TOKEN / ALERT_TELEGRAM_CHAT_ID");
    return false;
  }
  if (key && repeatHours > 0) {
    const state = readState();
    const last = Number(state[key] || 0);
    if (last && Date.now() - last < repeatHours * 3600000) return false;
  }
  try {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: String(text).slice(0, 4000),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) console.error(`Aviso Telegram: HTTP ${r.status}`);
    if (r.ok && key && repeatHours > 0) {
      const state = readState();
      state[key] = Date.now();
      writeState(state);
    }
    return r.ok;
  } catch (e) {
    console.error("Aviso Telegram:", e.message);
    return false;
  }
}
