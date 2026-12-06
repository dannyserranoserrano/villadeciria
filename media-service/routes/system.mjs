// Estado del sistema (panel) y prueba de avisos por Telegram.
import express from "express";
import {
  sb,
  requireAdmin,
  rateLimit,
  upload,
  storeImage,
  FB_PAGE_ID,
  FB_PAGE_TOKEN,
  IG_USER_ID,
} from "../core.mjs";
import { waConfigured, waStatus } from "../whatsapp.js";
import { youtubeConfigured } from "../youtube.mjs";
import { sendTelegram, telegramConfigured } from "../telegram.mjs";
import { sendAlert, alertsConfigured } from "../alerts.mjs";

const router = express.Router();

router.get("/system-status", requireAdmin, async (_req, res) => {
  const up = async (url) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
      return { up: true, status: r.status };
    } catch (e) {
      return { up: false, error: e.message };
    }
  };
  const graphOk = async (url) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
      const d = await r.json();
      return !d.error;
    } catch {
      return false;
    }
  };
  const [chat, n8n, openwa] = await Promise.all([
    up("http://127.0.0.1:8099/"),
    up("http://127.0.0.1:5678/healthz"),
    up("http://127.0.0.1:2785/api/health/ready"),
  ]);

  let whatsapp = { configured: waConfigured };
  try {
    whatsapp = await waStatus();
  } catch (e) {
    whatsapp = { configured: waConfigured, error: e.message };
  }

  const tokens = {};
  if (FB_PAGE_ID && FB_PAGE_TOKEN) {
    tokens.facebook = await graphOk(`https://graph.facebook.com/v21.0/${FB_PAGE_ID}?fields=id&access_token=${FB_PAGE_TOKEN}`);
  }
  if (IG_USER_ID && FB_PAGE_TOKEN) {
    tokens.instagram = await graphOk(`https://graph.facebook.com/v21.0/${IG_USER_ID}?fields=id&access_token=${FB_PAGE_TOKEN}`);
  }
  tokens.youtube = youtubeConfigured;

  let automations = [];
  try {
    const r = await sb("automations?select=key,label,enabled,last_run&order=label");
    automations = await r.json();
  } catch {
    /* ignore */
  }

  res.json({
    services: { media: { up: true }, chat, n8n, openwa },
    whatsapp,
    tokens,
    telegram: telegramConfigured,
    alertTelegram: alertsConfigured,
    automations: Array.isArray(automations) ? automations : [],
  });
});

// Envía un mensaje de prueba a Telegram (propietario).
router.post("/telegram-test", requireAdmin, rateLimit({ max: 5 }), async (_req, res) => {
  try {
    if (!telegramConfigured) return res.status(503).json({ error: "Telegram no configurado" });
    const ok = await sendTelegram("✅ Prueba de avisos de Villa de Ciria (desde el panel).");
    res.json({ ok });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Prueba del bot exclusivo de avisos de incidencias (admin).
router.post("/alert-test", requireAdmin, rateLimit({ max: 5 }), async (_req, res) => {
  try {
    if (!alertsConfigured) return res.status(503).json({ error: "Bot de avisos no configurado" });
    const ok = await sendAlert("✅ Prueba del bot de avisos de incidencias de Villa de Ciria.");
    res.json({ ok });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Cartel de la portada (público: el último vigente).
router.get("/poster", async (_req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const r = await sb(
      `posters?or=(until_date.is.null,until_date.gte.${today})&select=id,image,title,until_date&order=created_at.desc&limit=1`,
    );
    const rows = await r.json();
    res.json(Array.isArray(rows) && rows[0] ? rows[0] : null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Publica un cartel en la portada (admin).
router.post("/poster", requireAdmin, rateLimit({ max: 20 }), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Sube una imagen del cartel" });
    const { title, until_date } = req.body || {};
    const { url } = await storeImage(req.file, "posters");
    const ins = await sb("posters", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ image: url, title: title || null, until_date: until_date || null }),
    });
    const [created] = await ins.json();
    res.json({ ok: true, poster: created });
  } catch (err) {
    console.error("poster:", err);
    res.status(500).json({ error: err.message });
  }
});

// Quita un cartel (o todos) de la portada (admin).
router.post("/poster-delete", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.body?.id);
    if (id) await sb(`posters?id=eq.${id}`, { method: "DELETE" });
    else await sb("posters?id=gt.0", { method: "DELETE" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
