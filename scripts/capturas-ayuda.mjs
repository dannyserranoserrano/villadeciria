// Captura imágenes reales de la web para la Ayuda.
//
//   node --env-file=media-service/.env scripts/capturas-ayuda.mjs
//
// Genera public/help/<seccion>.webp (ignorado por git). Si además se define
// UPLOAD=1, las sube a R2 en uploads/ayuda/<seccion>.webp, que es de donde las
// sirve el manual (src/apps/web/manualContent.js).
//
// La sesión de las páginas de usuario se crea con la clave de servicio de
// Supabase (magic link), sin depender del CAPTCHA del login.
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "help");
mkdirSync(outDir, { recursive: true });

const requireFromMedia = createRequire(join(root, "media-service", "package.json"));
const sharp = requireFromMedia("sharp");

const BASE = process.env.CAPTURE_BASE_URL || "https://villadeciria.com";
const EMAIL = process.env.CAPTURE_EMAIL || "ayuda@villadeciria.com";
const SUPABASE_URL = process.env.SUPABASE_URL;
const SECRET = process.env.SUPABASE_SECRET_KEY;
const UPLOAD = process.env.UPLOAD === "1";

let session = null;
if (SUPABASE_URL && SECRET) {
  const gen = await fetch(`${SUPABASE_URL}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: { apikey: SECRET, Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "magiclink", email: EMAIL }),
  });
  if (!gen.ok) throw new Error(`No se pudo generar la sesión (${gen.status})`);
  const link = await gen.json();
  const ver = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: "POST",
    headers: { apikey: SECRET, Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "magiclink", token_hash: link.hashed_token }),
  });
  if (!ver.ok) throw new Error(`No se pudo verificar la sesión (${ver.status})`);
  session = await ver.json();
} else {
  console.warn("Sin SUPABASE_SECRET_KEY: las capturas de usuario requerirán sesión manual.");
}

const projectRef = SUPABASE_URL ? new URL(SUPABASE_URL).hostname.split(".")[0] : null;
const storageKey = projectRef ? `sb-${projectRef}-auth-token` : null;

const browser = await chromium.launch({ headless: true, executablePath: "/usr/bin/google-chrome" });

async function makePage({ mobile = false, auth = false } = {}) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 393, height: 852 } : { width: 1280, height: 820 },
    locale: "es-ES",
    serviceWorkers: "block",
  });
  if (auth && session && storageKey) {
    await context.addInitScript(
      ([key, value]) => localStorage.setItem(key, JSON.stringify(value)),
      [storageKey, session],
    );
  }
  return { context, page: await context.newPage() };
}

async function goto(page, path) {
  await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2400);
}

async function shot(page, name) {
  const jpg = join(outDir, `${name}.jpg`);
  await page.screenshot({ path: jpg, type: "jpeg", quality: 84 });
  await sharp(readFileSync(jpg)).webp({ quality: 82 }).toFile(join(outDir, `${name}.webp`));
  console.log("captura:", name);
}

// Portada y secciones de la web
{
  const { context, page } = await makePage();
  await goto(page, "/");
  await shot(page, "portada");

  await page.locator("#destacados").scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await shot(page, "destacados");

  await page.locator("#informacion").scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await shot(page, "informacion");

  await page.getByText("Refrán del día", { exact: true }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await shot(page, "juegos");

  await page.getByText("Clasificación del quiz", { exact: true }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await shot(page, "panel-informativo");

  await page.locator("#actividades").scrollIntoViewIfNeeded();
  const todos = page.locator("#actividades").getByRole("button", { name: "Todos", exact: true });
  if (await todos.count()) await todos.first().click();
  await page.waitForTimeout(700);
  await page.mouse.wheel(0, 320);
  await page.waitForTimeout(500);
  await shot(page, "actividades");

  await page.locator('[data-testid="chat-toggle"]').click();
  await page.waitForTimeout(500);
  await shot(page, "asistente-ia");
  await context.close();
}

// Páginas públicas
{
  const { context, page } = await makePage();
  for (const [name, path] of [
    ["galeria", "/galeria"],
    ["mapa", "/mapa"],
    ["calendario", "/calendario"],
    ["eventos", "/eventos"],
    ["comunidad", "/comunidad"],
    ["archivos-historicos", "/historia"],
    ["login", "/login"],
    ["ayuda", "/ayuda"],
  ]) {
    await goto(page, path);
    await shot(page, name);
  }

  const firstEvent = page.locator('a[href^="/eventos/"]').first();
  await goto(page, "/eventos");
  if (await firstEvent.count()) {
    await firstEvent.click();
    await page.waitForTimeout(1200);
    await shot(page, "evento-detalle");
  }

  await goto(page, "/historia");
  const doc = page.getByRole("button", { name: /Respuestas Generales del Catastro de Ensenada/ }).first();
  if (await doc.count()) {
    await doc.click();
    await page.waitForTimeout(900);
    await shot(page, "archivos-escuchar");
  }

  await goto(page, "/");
  const suggestion = page.getByRole("button", { name: "Sugerencias" }).last();
  if (await suggestion.count()) {
    await suggestion.click();
    await page.waitForTimeout(500);
    await shot(page, "sugerencias");
  }
  await context.close();
}

// Páginas de usuario
if (session && storageKey) {
  const { context, page } = await makePage({ auth: true });

  await goto(page, "/galeria");
  const card = page.locator(".gallery-item", { hasText: "Fotos Antiguas" }).first();
  if (await card.count()) {
    await card.getByRole("button", { name: "Ver más" }).click();
    await page.waitForTimeout(700);
    await shot(page, "galeria-subcategorias");
  }

  await goto(page, "/galeria");
  const zoomCard = page.locator(".gallery-item", { hasText: "Calles Empinadas" }).first();
  if (await zoomCard.count()) {
    await zoomCard.getByRole("button", { name: "Ver más" }).click();
    await page.waitForTimeout(500);
    await page.locator(".gallery-modal-img-wrapper").first().click();
    await page.waitForTimeout(700);
    const lb = page.getByTestId("lightbox");
    await lb.getByRole("button", { name: "Acercar" }).click();
    await lb.getByRole("button", { name: "Acercar" }).click();
    await page.waitForTimeout(300);
    await shot(page, "galeria-zoom");
  }

  for (const [name, path] of [
    ["loteria", "/loteria"],
    ["perfil", "/perfil"],
    ["mis-reservas", "/mis-reservas"],
    ["mis-loterias", "/mis-loterias"],
  ]) {
    await goto(page, path);
    await shot(page, name);
  }

  await goto(page, "/perfil");
  const deleteTitle = page.getByText("Eliminar mi cuenta", { exact: true }).first();
  if (await deleteTitle.count()) {
    await deleteTitle.click();
    await page.waitForTimeout(400);
    await shot(page, "cerrar-cuenta");
  }
  await context.close();
}

// Menú y mapa en móvil
{
  const { context, page } = await makePage({ mobile: true });
  await goto(page, "/");
  await page.locator('button[aria-label="Menú"]').click();
  await page.waitForTimeout(400);
  await shot(page, "menu-movil");
  await goto(page, "/mapa");
  await shot(page, "mapa-movil");
  await context.close();
}

await browser.close();

if (UPLOAD) {
  const { S3Client, PutObjectCommand } = requireFromMedia("@aws-sdk/client-s3");
  const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
  });
  for (const file of ["portada", "destacados", "informacion", "juegos", "panel-informativo", "actividades", "asistente-ia", "galeria", "galeria-subcategorias", "galeria-zoom", "mapa", "mapa-movil", "calendario", "eventos", "evento-detalle", "comunidad", "archivos-historicos", "archivos-escuchar", "login", "ayuda", "loteria", "perfil", "cerrar-cuenta", "mis-reservas", "mis-loterias", "sugerencias", "menu-movil"]) {
    const key = `uploads/ayuda/${file}.webp`;
    await s3.send(new PutObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
      Body: readFileSync(join(outDir, `${file}.webp`)),
      ContentType: "image/webp",
      CacheControl: "public, max-age=86400",
    }));
    console.log("subido:", key);
  }
}

console.log("Hecho. Imágenes en public/help/");
