// Respaldo del asistente IA (n8n) a través del servidor.
// Exige sesión válida o captcha (el webhook de n8n ya no es público).
import express from "express";
import { jwtVerify } from "jose";
import {
  rateLimit,
  verifyTurnstile,
  JWKS,
  SUPABASE_URL,
  N8N_CHAT_URL,
  N8N_CHAT_KEY,
} from "../core.mjs";

const router = express.Router();

async function hasValidSession(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : header;
  if (!token) return false;
  try {
    await jwtVerify(token, JWKS, { issuer: `${SUPABASE_URL}/auth/v1`, audience: "authenticated" });
    return true;
  } catch {
    return false;
  }
}

router.post("/chat-n8n", rateLimit({ max: 30 }), async (req, res) => {
  try {
    if (!(await hasValidSession(req)) && !(await verifyTurnstile(req.body?.captchaToken, req.ip))) {
      return res.status(403).json({ error: "Verificación de seguridad requerida." });
    }
    const r = await fetch(N8N_CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(N8N_CHAT_KEY ? { "X-Villa-Chat-Key": N8N_CHAT_KEY } : {}),
      },
      body: JSON.stringify({ pregunta: String(req.body?.pregunta || "").slice(0, 1000) }),
    });
    const data = await r.json().catch(() => ({}));
    return res.json(data);
  } catch (err) {
    console.error("chat-n8n error:", err.message);
    return res.status(502).json({ error: "El respaldo no está disponible." });
  }
});

export default router;
