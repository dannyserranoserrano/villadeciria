#!/usr/bin/env node
// ============================================================
// Importa fotos antiguas (p. ej. descargadas de Google Drive) a la galería.
//
//   node import-old-photos.mjs --dir /ruta/a/fotos [--category antiguas]
//
// - Cada SUBCARPETA de nivel 1 = una subcategoría (temática/peña).
// - Los archivos sueltos en la raíz van a "General".
// - Convierte a WebP, sube a R2 y crea las filas en site_gallery.
// ============================================================
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET = "villadeciria-web",
  R2_PUBLIC_URL,
  SUPABASE_URL,
  SUPABASE_SECRET_KEY,
  SUPABASE_ANON_KEY,
} = process.env;

const key = SUPABASE_SECRET_KEY || SUPABASE_ANON_KEY;
const arg = (name, def = null) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
};

const dir = arg("--dir");
const category = arg("--category", "antiguas");
if (!dir) {
  console.error("Uso: node import-old-photos.mjs --dir <carpeta> [--category antiguas]");
  process.exit(1);
}
if (!R2_PUBLIC_URL || !SUPABASE_URL || !key) {
  console.error("Faltan variables R2_*/SUPABASE_*");
  process.exit(1);
}

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
});

const IMG = new Set([".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".bmp", ".gif"]);
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/(^-|-$)/g, "").toLowerCase();

async function upload(buffer, prefix, name) {
  const k = `${prefix}/${slug(name)}-${crypto.randomBytes(4).toString("hex")}.webp`;
  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: k,
      Body: buffer,
      ContentType: "image/webp",
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return `${R2_PUBLIC_URL}/${k}`;
}

async function insertRow(image, groupTitle) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/site_gallery`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ category, group_title: groupTitle || null, image }),
  });
  if (!r.ok) throw new Error(`site_gallery ${r.status}: ${await r.text()}`);
}

async function ensureSubcategory(title) {
  if (!title) return;
  await fetch(`${SUPABASE_URL}/rest/v1/site_gallery_subcategories`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=ignore-duplicates,return=minimal",
    },
    body: JSON.stringify({ category, title }),
  });
}

async function processFile(full, subcat) {
  const ext = path.extname(full).toLowerCase();
  if (!IMG.has(ext)) return false;
  const base = path.basename(full, ext);
  try {
    const buf = await sharp(fs.readFileSync(full)).rotate().resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    const url = await upload(buf, `${category}/${slug(subcat || "general")}`, base);
    await insertRow(url, subcat || null);
    console.log(`  + ${subcat ? subcat + "/" : ""}${base} -> ${url}`);
    return true;
  } catch (e) {
    console.error(`  [!] ${full}: ${e.message}`);
    return false;
  }
}

async function main() {
  let count = 0;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  // Archivos sueltos en la raíz
  for (const e of entries) {
    if (e.isFile()) count += (await processFile(path.join(dir, e.name), null)) ? 1 : 0;
  }
  // Subcarpetas = subcategorías
  for (const e of entries) {
    if (!e.isDirectory() || e.name.startsWith(".")) continue;
    const sub = e.name;
    await ensureSubcategory(sub);
    const files = fs.readdirSync(path.join(dir, sub), { withFileTypes: true });
    for (const f of files) {
      if (f.isFile()) count += (await processFile(path.join(dir, sub, f.name), sub)) ? 1 : 0;
    }
  }
  console.log(`\nImportadas ${count} imágenes a la categoría "${category}".`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
