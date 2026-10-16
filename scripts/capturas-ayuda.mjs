// Captura imágenes reales de la web para la Ayuda (y los avisos del grupo).
//   CAPTURE_BASE_URL=https://www.villadeciria.com node scripts/capturas-ayuda.mjs
// Se guardan en public/help/<seccion>.jpg
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "help");
mkdirSync(outDir, { recursive: true });

const BASE = process.env.CAPTURE_BASE_URL || "https://www.villadeciria.com";
const EMAIL = process.env.CAPTURE_EMAIL || "ayuda@villadeciria.com";
const PASSWORD = process.env.CAPTURE_PASSWORD || "AyudaCiria-2026-user";

// [nombre, url]. Los "#seccion" se desplazan a la sección de la portada.
const ANON = [
  ["portada", "/"],
  ["galeria", "/#galeria"],
  ["mapa", "/#mapa"],
  ["informacion", "/#informacion"],
  ["servicios", "/#servicios"],
  ["actividades", "/#actividades"],
  ["calendario", "/calendario"],
  ["comunidad", "/comunidad"],
  ["vecinos", "/vecinos"],
  ["eventos", "/eventos"],
  ["ayuda", "/ayuda"],
  ["sugerencias", "/sugerencias"],
  ["login", "/login"],
  ["registro", "/registro"],
];
const AUTH = [
  ["loteria", "/loteria"],
  ["mis-reservas", "/mis-reservas"],
  ["mis-loterias", "/mis-loterias"],
  ["perfil", "/perfil"],
];

async function shot(page, name, path) {
  const hash = path.includes("#") ? "#" + path.split("#")[1] : "";
  const clean = path.split("#")[0];
  await page.goto(BASE + clean, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1400);
  if (hash) {
    await page.evaluate((h) => document.querySelector(h)?.scrollIntoView(), hash);
    await page.waitForTimeout(1400);
  }
  await page.screenshot({ path: join(outDir, `${name}.jpg`), type: "jpeg", quality: 80 });
  console.log("captura:", name);
}

const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 820 }, locale: "es-ES" });
const page = await ctx.newPage();

for (const [n, p] of ANON) await shot(page, n, p);

// Inicia sesión para las páginas de usuario.
await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
await page.locator("#email").fill(EMAIL);
await page.locator("#password").fill(PASSWORD);
await page.getByRole("button", { name: "Entrar", exact: true }).click();
await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(1500);

for (const [n, p] of AUTH) await shot(page, n, p);

await browser.close();
console.log("Hecho. Imágenes en public/help/");
