// Avisos por correo a suscriptores y buzón de sugerencias.
import express from "express";
import {
  mailer,
  MAIL_USER,
  emailSite,
  escapeHtml,
  verifyTurnstile,
  requireAdmin,
  rateLimit,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  SUPABASE_SECRET_KEY,
} from "../core.mjs";
import { sendTelegram } from "../telegram.mjs";

const router = express.Router();

async function getSubscriberEmails() {
  const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/newsletter_subscriptions?enabled=eq.true&select=email`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  const rows = await r.json();
  if (!Array.isArray(rows)) return [];
  return [...new Set(rows.map((x) => x.email).filter(Boolean))];
}

// Envía un aviso manual a todos los suscriptores.
router.post("/notify", requireAdmin, rateLimit({ max: 5 }), async (req, res) => {
  try {
    const { subject, message } = req.body || {};
    if (!subject || !message) return res.status(400).json({ error: "Faltan 'subject' o 'message'" });
    if (!mailer) return res.status(500).json({ error: "Correo no configurado (MAIL_USER/MAIL_PSSWD)" });
    const emails = await getSubscriberEmails();
    let sent = 0;
    for (const to of emails) {
      try {
        await mailer.sendMail({
          from: `Villa de Ciria <${MAIL_USER}>`,
          to,
          subject,
          html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6">${String(message).replace(/\n/g, "<br>")}${emailSite()}</div>`,
        });
        sent++;
      } catch (e) {
        console.error("Error enviando a", to, e.message);
      }
    }
    return res.json({ ok: true, total: emails.length, sent });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Correo de prueba solo a quien lo pide.
router.post("/notify-test", requireAdmin, rateLimit({ max: 3 }), async (req, res) => {
  try {
    if (!mailer) return res.status(500).json({ error: "Correo no configurado (MAIL_USER/MAIL_PSSWD)" });
    if (!req.userEmail) return res.status(400).json({ error: "No se pudo obtener tu email" });
    await mailer.sendMail({
      from: `Villa de Ciria <${MAIL_USER}>`,
      to: req.userEmail,
      subject: "Prueba de avisos — Villa de Ciria",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6">
        <p>Este es un correo de <b>prueba</b> del sistema de avisos de Villa de Ciria.</p>
        <p>Si lo recibes, el envío de correos funciona correctamente.</p>${emailSite()}
      </div>`,
    });
    return res.json({ ok: true, to: req.userEmail });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Buzón de sugerencias (público): llega al correo del pueblo.
router.post("/suggest", rateLimit({ windowMs: 3600000, max: 5 }), async (req, res) => {
  try {
    const { name, email, message, website, captchaToken } = req.body || {};
    if (website) return res.json({ ok: true }); // campo trampa: ignorar bots
    if (!(await verifyTurnstile(captchaToken, req.ip))) {
      return res.status(403).json({ error: "Verificación de seguridad fallida. Vuelve a intentarlo." });
    }
    const text = String(message || "").trim().slice(0, 4000);
    if (text.length < 5) return res.status(400).json({ error: "El mensaje es demasiado corto." });
    if (!mailer) return res.status(503).json({ error: "El buzón no está disponible ahora mismo." });
    const from = String(email || "").trim().slice(0, 120);
    const who = String(name || "").trim().slice(0, 80);
    await mailer.sendMail({
      from: `Buzón Villa de Ciria <${MAIL_USER}>`,
      to: MAIL_USER,
      replyTo: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(from) ? from : undefined,
      subject: "Nueva sugerencia desde la web",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
        <p><b>De:</b> ${who ? escapeHtml(who) : "Anónimo"}${from ? ` &lt;${escapeHtml(from)}&gt;` : ""}</p>
        <p style="white-space:pre-wrap">${escapeHtml(text)}</p>${emailSite()}
      </div>`,
    });
    console.log(`suggest: mensaje de ${who || "Anónimo"}${from ? ` <${from}>` : ""}`);
    sendTelegram(`💡 <b>Nueva sugerencia</b>\nDe: ${who || "Anónimo"}${from ? ` (${from})` : ""}\n\n${text}`).catch(() => {});
    return res.json({ ok: true });
  } catch (err) {
    console.error("suggest error:", err);
    return res.status(500).json({ error: "No se pudo enviar la sugerencia." });
  }
});

export default router;
