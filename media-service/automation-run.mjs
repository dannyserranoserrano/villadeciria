// ============================================================
// Ejecución de una automatización personalizada + historial.
// Compartido por el timer (notify-events.mjs) y el panel (routes/social.mjs).
// ============================================================
import { sb, mailer, MAIL_USER, PUBLIC_URL } from "./core.mjs";
import { waSendText, waSendPost } from "./whatsapp.js";
import { publishToFacebook, publishToInstagram, generateText } from "./social-publish.mjs";
import { runAction } from "./actions.mjs";

const wrap = (inner) =>
  `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">${inner}` +
  `<hr style="border:none;border-top:1px solid #e5e7eb">` +
  `<p style="font-size:12px"><a href="${PUBLIC_URL}">${PUBLIC_URL}</a></p></div>`;

async function randomGalleryImage() {
  try {
    const r = await sb("site_gallery?select=image&limit=500");
    const rows = await r.json();
    const imgs = (Array.isArray(rows) ? rows : []).filter((x) => x.image);
    if (!imgs.length) return null;
    return imgs[Math.floor(Math.random() * imgs.length)].image;
  } catch {
    return null;
  }
}

// Últimos textos enviados por una automatización (para no repetir ideas).
async function recentTexts(key, limit = 8) {
  try {
    const r = await sb(
      `automation_runs?automation_key=eq.${key}&select=text&order=created_at.desc&limit=${limit}`,
    );
    const rows = await r.json();
    return (Array.isArray(rows) ? rows : [])
      .map((x) => (x.text || "").trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

// Genera el contenido (si es IA), lo envía por el canal y registra el resultado
// en `automation_runs`. `manual: true` cuando lo lanza el panel (prueba), para no
// confundirlo con la ejecución programada.
export async function executeAutomation(a, { manual = false, context = null } = {}) {
  const result = {
    key: a.key,
    label: a.label || "",
    channel: a.channel || null,
    target: a.target || null,
    text: null,
    image: null,
    status: "ok",
    error: null,
    manual,
  };
  try {
    if (a.action_type) {
      const r = await runAction(a, { manual, context });
      // Registrar resultado (igual que abajo) se hace después; devolvemos ya.
      // Pero aún registramos en automation_runs. Copiamos campos.
      result.status = r.status || result.status;
      result.text = r.text ?? result.text;
      result.image = r.image ?? result.image;
      result.error = r.error ?? result.error;
      // Registrar run
      try {
        await sb("automation_runs", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            automation_key: result.key,
            label: result.label,
            channel: result.channel,
            target: result.target,
            text: result.text,
            image_url: result.image,
            status: result.status,
            error: result.error,
            manual: result.manual,
          }),
        });
      } catch (e) {
        console.error("automation_runs:", e.message);
      }
      return result;
    }
    let text = a.text || "";
    if (a.content_mode === "ai") {
      const kind = a.channel === "facebook" || a.channel === "instagram" ? "social" : "message";
      let prompt = a.prompt || a.label;
      if (context) prompt += `\n\nContexto del disparador (datos recién creados):\n${context}`;
      const prev = await recentTexts(a.key);
      if (prev.length) {
        prompt +=
          "\n\nImportante: no repitas ni parafrasees estos mensajes ya enviados; usa otro tema/enfoque:\n- " +
          prev.join("\n- ");
      }
      text = await generateText(prompt, kind);
    }
    if (!text) throw new Error("sin texto");
    result.text = text;

    let image = a.image_url || null;
    if (!image && (a.channel === "instagram" || a.action === "image")) image = await randomGalleryImage();
    result.image = image;

    if (a.channel === "whatsapp") {
      const chatId = a.target || process.env.WHATSAPP_GROUP_ID;
      if (!chatId) throw new Error("sin grupo destino");
      // Si la automatización lleva imagen (p. ej. una captura de /help/), se adjunta.
      if (a.image_url) await waSendPost(chatId, text, a.image_url);
      else await waSendText(chatId, text);
      result.target = chatId;
    } else if (a.channel === "facebook") {
      await publishToFacebook(text, image);
    } else if (a.channel === "instagram") {
      await publishToInstagram(text, image);
    } else if (a.channel === "email") {
      if (!mailer) throw new Error("correo no configurado");
      await mailer.sendMail({
        from: `Villa de Ciria <${MAIL_USER}>`,
        to: a.target || MAIL_USER,
        subject: a.label || "Villa de Ciria",
        html: wrap(text.replace(/\n/g, "<br>")),
      });
    } else {
      throw new Error("canal no válido");
    }
  } catch (e) {
    result.status = "error";
    result.error = e.message;
  }

  try {
    await sb("automation_runs", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        automation_key: result.key,
        label: result.label,
        channel: result.channel,
        target: result.target,
        text: result.text,
        image_url: result.image,
        status: result.status,
        error: result.error,
        manual: result.manual,
      }),
    });
  } catch (e) {
    console.error("automation_runs:", e.message);
  }
  return result;
}
