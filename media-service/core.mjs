// ============================================================
// Núcleo del servicio de medios: entorno, clientes y utilidades
// compartidas por los routers (routes/*.mjs).
// ============================================================
import "dotenv/config";
import dns from "node:dns";
import crypto from "node:crypto";

// La máquina no tiene IPv6 de salida; evita que fetch intente AAAA primero.
dns.setDefaultResultOrder("ipv4first");
import nodemailer from "nodemailer";
import multer from "multer";
import sharp from "sharp";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { PUBLIC_URL, SITE_URL } from "./site.mjs";
export { PUBLIC_URL, SITE_URL };

export const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET = "villadeciria-web",
  R2_PUBLIC_URL,
  R2_PUBLIC_DEV_URL = "",
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  SUPABASE_SECRET_KEY,
  MAIL_USER,
  MAIL_PSSWD,
  VISION_API_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  VISION_API_KEY,
  VISION_MODEL = "gemini-flash-lite-latest",
  MEDIA_PORT = "8100",
  TURNSTILE_SECRET_KEY,
  N8N_CHAT_URL = "http://127.0.0.1:5678/webhook/villa-chat",
  N8N_CHAT_KEY,
  WHATSAPP_MEDIA_CHAT_IDS = "",
  FB_PAGE_ID,
  FB_PAGE_TOKEN,
  IG_USER_ID,
} = process.env;

if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_PUBLIC_URL) {
  console.error("Faltan variables R2_* en el entorno");
  process.exit(1);
}
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Faltan SUPABASE_URL / SUPABASE_ANON_KEY");
  process.exit(1);
}

export const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
});

export const JWKS = createRemoteJWKSet(new URL(`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`));

export const mailer =
  MAIL_USER && MAIL_PSSWD
    ? nodemailer.createTransport({ service: "gmail", auth: { user: MAIL_USER, pass: MAIL_PSSWD } })
    : null;

// Mención final obligatoria a la web en todos los correos.
export const emailSite = () =>
  `<p style="font-size:12px;color:#888;margin-top:12px"><a href="${PUBLIC_URL}">${PUBLIC_URL}</a></p>`;

// Cliente REST de Supabase con la clave de servicio (salta la RLS).
export async function sb(path, opts = {}) {
  const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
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

export async function verifyUser(req, res) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : header;
  if (!token) {
    res.status(401).json({ error: "Falta el token" });
    return null;
  }
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `${SUPABASE_URL}/auth/v1`,
      audience: "authenticated",
    });
    req.userEmail = payload.email || null;
    return payload.sub;
  } catch {
    res.status(401).json({ error: "Token inválido" });
    return null;
  }
}

export async function requireAuth(req, res, next) {
  const uid = await verifyUser(req, res);
  if (!uid) return;
  req.userId = uid;
  next();
}

// Comprueba el rol (role >= 1 = admin; 2 = propietario).
async function roleAtLeast(uid, min) {
  const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${uid}&select=role`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  const rows = await r.json();
  return Array.isArray(rows) && Number(rows[0]?.role) >= min;
}

export async function requireAdmin(req, res, next) {
  const uid = await verifyUser(req, res);
  if (!uid) return;
  if (!(await roleAtLeast(uid, 1))) {
    return res.status(403).json({ error: "Se requieren permisos de administrador" });
  }
  req.userId = uid;
  next();
}

export async function requireOwner(req, res, next) {
  const uid = await verifyUser(req, res);
  if (!uid) return;
  if (!(await roleAtLeast(uid, 2))) {
    return res.status(403).json({ error: "Solo el propietario" });
  }
  req.userId = uid;
  next();
}

// Rate limiting sencillo en memoria (por usuario o IP).
const buckets = new Map();
export function rateLimit({ windowMs = 60000, max = 30 } = {}) {
  return (req, res, next) => {
    const key = req.userId || req.ip;
    const now = Date.now();
    const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) return res.status(429).json({ error: "Demasiadas solicitudes, inténtalo más tarde." });
    arr.push(now);
    buckets.set(key, arr);
    next();
  };
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error("Solo se permiten imágenes"));
  },
});

export const uploadAttachments = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 5 },
});

export const EXT_BY_TYPE = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "image/heic": ".heic",
  "image/heif": ".heif",
};

// Convierte a WebP reescalando (máx. 1920 px por defecto).
export function toWebp(buffer, { size = 1920, quality = 82 } = {}) {
  return sharp(buffer)
    .rotate()
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .webp({ quality })
    .toBuffer();
}

// Detecta si un buffer es WebP (cabecera RIFF....WEBP).
export function isWebp(buffer) {
  return Boolean(
    buffer &&
      buffer.length >= 12 &&
      buffer[0] === 0x52 && // R
      buffer[1] === 0x49 && // I
      buffer[2] === 0x46 && // F
      buffer[3] === 0x46 && // F
      buffer[8] === 0x57 && // W
      buffer[9] === 0x45 && // E
      buffer[10] === 0x42 && // B
      buffer[11] === 0x50, // P
  );
}

// Convierte a WebP optimizando el peso. Si ya es WebP, solo reescala/recomprime
// cuando el resultado pesa menos que el original; si no, conserva el original.
export async function optimizeWebp(buffer, opts = {}) {
  if (isWebp(buffer)) {
    try {
      const webp = await toWebp(buffer, opts);
      return { buffer: webp.length < buffer.length ? webp : buffer, isWebp: true };
    } catch {
      return { buffer, isWebp: true };
    }
  }
  return { buffer: await toWebp(buffer, opts), isWebp: false };
}

// Convierte a WebP y lo guarda en R2 → { url, key }.
export async function storeImage(file, prefix) {
  let buffer;
  try {
    const { buffer: optimized } = await optimizeWebp(file.buffer);
    buffer = optimized;
    const meta = await sharp(buffer).metadata();
    if (meta.format !== "webp") throw new Error("la conversión no produjo un WebP válido");
  } catch (e) {
    console.error("Conversión a WebP fallida:", e.message);
    throw new Error("No se pudo procesar la imagen. Prueba con JPG, PNG o WebP.");
  }
  const key = `${prefix}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.webp`;
  await s3.send(
    new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, Body: buffer, ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable" }),
  );
  return { url: `${R2_PUBLIC_URL}/${key}`, key };
}

export const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Verifica el token de Cloudflare Turnstile (solo si hay clave configurada).
export async function verifyTurnstile(token, ip) {
  if (!TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: TURNSTILE_SECRET_KEY, response: token, remoteip: ip }),
    });
    const d = await r.json();
    return Boolean(d.success);
  } catch (e) {
    console.error("turnstile verify:", e.message);
    return false;
  }
}
