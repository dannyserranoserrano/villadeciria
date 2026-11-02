// Redes sociales: redacción con IA, calendario de publicaciones, informe de
// métricas y panel de automatizaciones.
import express from "express";
import {
  sb,
  mailer,
  MAIL_USER,
  requireAdmin,
  rateLimit,
  VISION_API_URL,
  VISION_API_KEY,
  VISION_MODEL,
  FB_PAGE_ID,
  FB_PAGE_TOKEN,
  IG_USER_ID,
} from "../core.mjs";
import { buildSocialReport, renderSocialReportHtml } from "../social-report.mjs";
import { publishToFacebook, publishToInstagram } from "../social-publish.mjs";
import { waSendPost, waSendPostToGroup } from "../whatsapp.js";
import { executeAutomation } from "../automation-run.mjs";

const router = express.Router();

// Genera un texto (caption + hashtags) para redes sociales con el LLM.
router.post("/social-caption", requireAdmin, rateLimit({ max: 20 }), async (req, res) => {
  try {
    if (!VISION_API_KEY) return res.status(503).json({ error: "IA no configurada" });
    const title = String(req.body?.title || "").slice(0, 200);
    const description = String(req.body?.description || "").slice(0, 800);
    const r = await fetch(VISION_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${VISION_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: VISION_MODEL,
        max_tokens: 240,
        messages: [
          {
            role: "system",
            content:
              "Eres el community manager de Villa de Ciria (un pueblo de Soria). Escribes textos " +
              "breves, cercanos y en español para redes sociales (Instagram, Facebook, X). Devuelve " +
              "SOLO el texto final: 1-2 frases con gancho y, en una segunda línea, de 5 a 8 hashtags " +
              "relevantes (incluye #Ciria y #Soria). Sin comillas, sin markdown.",
          },
          { role: "user", content: `Título: ${title}\nDescripción: ${description}\nEscribe el texto para redes.` },
        ],
      }),
    });
    const d = await r.json();
    const caption = String(d.choices?.[0]?.message?.content || "").trim();
    if (!caption) return res.status(502).json({ error: "No se pudo generar el texto" });
    res.json({ caption });
  } catch (err) {
    console.error("social-caption:", err);
    res.status(500).json({ error: err.message });
  }
});

// ---- Calendario de redes (social_posts) ----

// Lista de publicaciones (borradores, programadas, publicadas).
router.get("/social-posts", requireAdmin, async (req, res) => {
  try {
    const status = req.query.status
      ? `&status=eq.${String(req.query.status).replace(/[^a-z]/g, "")}`
      : "";
    const r = await sb(
      `social_posts?select=*${status}&order=scheduled_at.asc.nullslast,created_at.desc&limit=300`,
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crea una publicación (borrador; si lleva fecha, programada).
router.post("/social-posts", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const net = String(req.body?.network || "").replace(/[^a-z]/g, "");
    const text = String(req.body?.body || "").trim().slice(0, 3000);
    if (!net || !text) return res.status(400).json({ error: "Faltan la red o el texto" });
    const scheduled = req.body?.scheduled_at || null;
    const imageUrls = Array.isArray(req.body?.image_urls)
      ? req.body.image_urls.map((u) => String(u).slice(0, 500)).filter(Boolean).slice(0, 10)
      : (req.body?.image_url ? [String(req.body.image_url).slice(0, 500)] : []);
    const ins = await sb("social_posts", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        network: net,
        body: text,
        image_url: imageUrls[0] || null,
        image_urls: imageUrls.length ? imageUrls : null,
        target: req.body?.target ? String(req.body.target).slice(0, 200) : null,
        scheduled_at: scheduled,
        source_type: req.body?.source_type || "manual",
        source_id: req.body?.source_id || null,
        status: scheduled ? "scheduled" : "draft",
        created_by: req.userId,
      }),
    });
    const [created] = await ins.json();
    res.json({ ok: true, post: created });
  } catch (err) {
    console.error("social-posts:", err);
    res.status(500).json({ error: err.message });
  }
});

// Actualiza texto/imagen/fecha/estado de una publicación.
router.post("/social-posts-update", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = Number(req.body?.id);
    if (!id) return res.status(400).json({ error: "Falta id" });
    const fields = {};
    if (typeof req.body.body === "string") fields.body = req.body.body.slice(0, 3000);
    if ("image_urls" in req.body) {
      const urls = Array.isArray(req.body.image_urls)
        ? req.body.image_urls.map((u) => String(u).slice(0, 500)).filter(Boolean).slice(0, 10)
        : [];
      fields.image_urls = urls.length ? urls : null;
      fields.image_url = urls[0] || null;
    } else if ("image_url" in req.body) {
      fields.image_url = req.body.image_url ? String(req.body.image_url).slice(0, 500) : null;
      fields.image_urls = req.body.image_url ? [String(req.body.image_url).slice(0, 500)] : null;
    }
    if ("target" in req.body) fields.target = req.body.target ? String(req.body.target).slice(0, 200) : null;
    if ("scheduled_at" in req.body) {
      fields.scheduled_at = req.body.scheduled_at || null;
      fields.status = req.body.scheduled_at ? "scheduled" : "draft";
    }
    if (req.body.status) fields.status = String(req.body.status).replace(/[^a-z]/g, "");
    if (!Object.keys(fields).length) return res.status(400).json({ error: "Nada que actualizar" });
    await sb(`social_posts?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(fields) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Marca una publicación como publicada. Si es de Facebook y hay token de página,
// se publica de verdad en la Página; si no, solo se marca (manual).
router.post("/social-posts-publish", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = Number(req.body?.id);
    if (!id) return res.status(400).json({ error: "Falta id" });
    const r = await sb(`social_posts?id=eq.${id}&select=id,network,body,image_url,image_urls,target`);
    const [post] = await r.json();
    if (!post) return res.status(404).json({ error: "No encontrada" });

    let external_id = null;
    let auto = false;
    let publish = null;
    const images = Array.isArray(post.image_urls) && post.image_urls.length
      ? post.image_urls
      : (post.image_url ? [post.image_url] : []);
    if (post.network === "facebook" && FB_PAGE_ID && FB_PAGE_TOKEN) {
      publish = () => publishToFacebook(post.body, images);
    } else if (post.network === "instagram" && IG_USER_ID && FB_PAGE_TOKEN) {
      publish = () => publishToInstagram(post.body, images);
    } else if (post.network === "whatsapp") {
      publish = async () => {
        const out = post.target
          ? await waSendPost(post.target, post.body, images)
          : await waSendPostToGroup(post.body, images);
        return out?.messageId || null;
      };
    }
    if (publish) {
      try {
        external_id = await publish();
        auto = true;
      } catch (e) {
        await sb(`social_posts?id=eq.${id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "failed", error: e.message }),
        });
        return res.status(502).json({ error: `${post.network}: ${e.message}` });
      }
    }
    await sb(`social_posts?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "published",
        published_at: new Date().toISOString(),
        external_id,
        error: null,
      }),
    });
    res.json({ ok: true, auto, external_id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/social-posts-delete", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const id = Number(req.body?.id);
    if (!id) return res.status(400).json({ error: "Falta id" });
    await sb(`social_posts?id=eq.${id}`, { method: "DELETE" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Informe de métricas de Facebook + Instagram.
router.get("/social-report", requireAdmin, async (_req, res) => {
  try {
    res.json(await buildSocialReport());
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// Envía el informe por correo al administrador.
router.post("/social-report-send", requireAdmin, rateLimit({ max: 10 }), async (_req, res) => {
  try {
    if (!mailer) return res.status(503).json({ error: "Correo no configurado" });
    const report = await buildSocialReport();
    await mailer.sendMail({
      from: `Villa de Ciria <${MAIL_USER}>`,
      to: MAIL_USER,
      subject: "Informe de redes — Villa de Ciria",
      html: renderSocialReportHtml(report),
    });
    res.json({ ok: true, to: MAIL_USER });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Panel de automatizaciones (ver/activar/cambiar horario).
router.get("/automations", requireAdmin, async (_req, res) => {
  try {
    const r = await sb(
      "automations?select=key,label,description,enabled,hour,day,minutes,kind,channel,target," +
        "content_mode,prompt,text,image_url,schedule,trigger,end_at,action_type,channels,days,run_at,last_run,config,icon&order=kind.desc,label",
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crea una automatización personalizada.
router.post("/automations-create", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const b = req.body || {};
    const label = String(b.label || "").trim().slice(0, 80);
    const channel = ["whatsapp", "facebook", "instagram", "email"].includes(b.channel) ? b.channel : null;
    const channels = Array.isArray(b.channels)
      ? b.channels.filter((c) => ["whatsapp", "facebook", "instagram", "email"].includes(c))
      : (channel ? [channel] : []);
    const schedule = ["once", "daily", "weekly", "custom_days"].includes(b.schedule) ? b.schedule : "daily";
    const TRIGGERS = ["new_event", "new_activity", "new_gallery", "new_neighbor", "new_poll", "new_chat_message"];
    const trigger = TRIGGERS.includes(b.trigger) ? b.trigger : null;
    if (!label || !channel) return res.status(400).json({ error: "Faltan nombre o canal" });
    const key = "custom_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const row = {
      key,
      kind: "custom",
      label,
      description: "Automatización personalizada",
      channel: channels[0] || channel,
      channels: channels.length ? channels : null,
      target: b.target ? String(b.target).slice(0, 200) : null,
      content_mode: b.content_mode === "ai" ? "ai" : "manual",
      prompt: b.prompt ? String(b.prompt).slice(0, 1500) : null,
      text: b.text ? String(b.text).slice(0, 4000) : null,
      image_url: b.image_url ? String(b.image_url).slice(0, 500) : null,
      icon: /^ri-[a-z0-9-]+$/.test(String(b.icon || "")) ? b.icon : null,
      config: (() => {
        const cfg = { ...(b.config || {}) };
        if (b.group !== undefined) cfg.group = b.group !== false;
        if (Array.isArray(b.recipients)) cfg.recipients = b.recipients;
        if (b.custom_email) cfg.custom_email = String(b.custom_email).slice(0, 200);
        return Object.keys(cfg).length ? cfg : null;
      })(),
      schedule: trigger ? null : schedule,
      trigger,
      end_at: b.end_at ? new Date(b.end_at).toISOString() : null,
      hour: trigger ? null : (b.hour === "" || b.hour == null ? null : Math.max(0, Math.min(23, Number(b.hour)))),
      day: b.day === "" || b.day == null ? null : Math.max(0, Math.min(6, Number(b.day))),
      days: Array.isArray(b.days) ? b.days.map((n) => Math.max(0, Math.min(6, Number(n)))).filter((n) => !Number.isNaN(n)) : null,
      run_at: schedule === "once" && b.run_at ? new Date(b.run_at).toISOString() : null,
      enabled: b.enabled !== false,
      last_run: trigger ? new Date().toISOString() : null,
    };
    const ins = await sb("automations", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(row),
    });
    const [created] = await ins.json();
    res.json({ ok: true, automation: created });
  } catch (err) {
    console.error("automations-create:", err);
    res.status(500).json({ error: err.message });
  }
});

router.post("/automations-update", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const key = String(req.body?.key || "").replace(/[^a-z0-9_]/g, "");
    if (!key) return res.status(400).json({ error: "Falta key" });
    const b = req.body;
    const fields = { updated_at: new Date().toISOString() };
    if ("enabled" in b) fields.enabled = Boolean(b.enabled);
    if ("hour" in b) fields.hour = b.hour === null || b.hour === "" ? null : Math.max(0, Math.min(23, Number(b.hour)));
    if ("day" in b) fields.day = b.day === null || b.day === "" ? null : Math.max(0, Math.min(6, Number(b.day)));
    if ("days" in b) fields.days = Array.isArray(b.days) ? b.days.map((n) => Math.max(0, Math.min(6, Number(n)))).filter((n) => !Number.isNaN(n)) : null;
    if ("minutes" in b) fields.minutes = b.minutes === null || b.minutes === "" ? null : Math.max(1, Math.min(1440, Number(b.minutes)));
    if ("label" in b) fields.label = String(b.label || "").slice(0, 80);
    if ("channels" in b) {
      const chs = Array.isArray(b.channels) ? b.channels.filter((c) => ["whatsapp", "facebook", "instagram", "email"].includes(c)) : [];
      fields.channels = chs.length ? chs : null;
      fields.channel = chs[0] || fields.channel || null;
    } else if ("channel" in b && ["whatsapp", "facebook", "instagram", "email"].includes(b.channel)) {
      fields.channel = b.channel;
      fields.channels = [b.channel];
    }
    if ("target" in b) fields.target = b.target ? String(b.target).slice(0, 200) : null;
    if ("content_mode" in b) fields.content_mode = b.content_mode === "ai" ? "ai" : "manual";
    if ("prompt" in b) fields.prompt = b.prompt ? String(b.prompt).slice(0, 1500) : null;
    if ("text" in b) fields.text = b.text ? String(b.text).slice(0, 4000) : null;
    if ("image_url" in b) fields.image_url = b.image_url ? String(b.image_url).slice(0, 500) : null;
    if ("icon" in b) fields.icon = /^ri-[a-z0-9-]+$/.test(String(b.icon || "")) ? b.icon : null;
    if ("schedule" in b && ["once", "daily", "weekly", "custom_days"].includes(b.schedule)) fields.schedule = b.schedule;
    const TRIGGERS = ["new_event", "new_activity", "new_gallery", "new_neighbor", "new_poll", "new_chat_message"];
    if ("trigger" in b) {
      fields.trigger = TRIGGERS.includes(b.trigger) ? b.trigger : null;
      if (fields.trigger) {
        fields.schedule = null;
        fields.last_run = new Date().toISOString();
      }
    }
    if ("run_at" in b) fields.run_at = b.run_at ? new Date(b.run_at).toISOString() : null;
    if ("end_at" in b) fields.end_at = b.end_at ? new Date(b.end_at).toISOString() : null;
    if ("config" in b) fields.config = b.config || null;
    if ("group" in b || "recipients" in b || "custom_email" in b) {
      const r = await sb(`automations?key=eq.${key}&select=config`);
      const [cur] = await r.json();
      const cfg = { ...(cur?.config || {}) };
      if ("group" in b) cfg.group = b.group !== false;
      if ("recipients" in b) cfg.recipients = Array.isArray(b.recipients) ? b.recipients : [];
      if ("custom_email" in b) cfg.custom_email = b.custom_email ? String(b.custom_email).slice(0, 200) : null;
      fields.config = Object.keys(cfg).length ? cfg : null;
    }
    await sb(`automations?key=eq.${key}`, { method: "PATCH", body: JSON.stringify(fields) });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Borra una automatización (personalizada o del sistema).
router.post("/automations-delete", requireAdmin, rateLimit({ max: 60 }), async (req, res) => {
  try {
    const key = String(req.body?.key || "").replace(/[^a-z0-9_]/g, "");
    if (!key) return res.status(400).json({ error: "Falta key" });
    await sb(`automations?key=eq.${key}`, { method: "DELETE" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Ejecuta una automatización AHORA (prueba manual desde el panel).
router.post("/automations-run", requireAdmin, rateLimit({ max: 20 }), async (req, res) => {
  try {
    const key = String(req.body?.key || "").replace(/[^a-z0-9_]/g, "");
    if (!key) return res.status(400).json({ error: "Falta key" });
    const r = await sb(`automations?key=eq.${key}&select=*`);
    const [a] = await r.json();
    if (!a) return res.status(404).json({ error: "No encontrada" });
    const result = await executeAutomation(a, { manual: true, context: req.body?.context || null });
    if (result.status !== "ok") return res.status(502).json({ error: result.error, result });
    res.json({ ok: true, result });
  } catch (err) {
    console.error("automations-run:", err);
    res.status(500).json({ error: err.message });
  }
});

// Historial de ejecuciones (opcionalmente de una automatización concreta).
router.get("/automations-runs", requireAdmin, async (req, res) => {
  try {
    const key = String(req.query.key || "").replace(/[^a-z0-9_]/g, "");
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const filter = key ? `&automation_key=eq.${key}` : "";
    const r = await sb(
      "automation_runs?select=id,automation_key,label,channel,target,text,status,error,manual,created_at" +
        `${filter}&order=created_at.desc&limit=${limit}`,
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
