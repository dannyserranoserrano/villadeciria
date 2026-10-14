// ============================================================
// Avisos al propietario por Telegram (Bot API).
// Requiere TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID.
// ============================================================
const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;

export const telegramConfigured = Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID);

export async function sendTelegram(text) {
  if (!telegramConfigured) return false;
  try {
    const r = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: String(text).slice(0, 4000),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    return r.ok;
  } catch {
    return false;
  }
}
