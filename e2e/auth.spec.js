import { test, expect } from "@playwright/test";
import { login } from "./helpers.js";

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
const adminEmail = process.env.E2E_ADMIN_EMAIL;
const adminPassword = process.env.E2E_ADMIN_PASSWORD;

const pad = (n) => String(n).padStart(2, "0");
const localDateTime = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

test.describe("Flujos autenticados (usuario)", () => {
  test.skip(!email || !password, "Faltan E2E_EMAIL / E2E_PASSWORD");

  test("crear y borrar un evento", async ({ page }) => {
    await login(page, email, password);

    await page.goto("/eventos/nuevo");
    const name = `E2E evento ${Date.now()}`;
    await page.getByLabel("Nombre del evento").fill(name);
    await page.getByLabel("Descripción").fill("Evento de prueba automatizado (se borra solo).");

    // Espera a que carguen las actividades y elige la primera
    const select = page.getByLabel("Tipo de actividad");
    await expect(select.locator("option")).not.toHaveCount(1);
    await select.selectOption({ index: 1 });

    const price = page.getByLabel("Precio (€)");
    if (await price.isEnabled()) await price.fill("5");

    await page.getByLabel("Fecha y hora").fill(localDateTime(new Date(Date.now() + 7 * 24 * 3600 * 1000)));
    await page.getByRole("button", { name: "Crear evento" }).click();

    await expect(page.getByRole("heading", { name })).toBeVisible({ timeout: 15000 });

    // Limpieza: borra el evento creado
    page.on("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Borrar" }).click();
    await expect(page).toHaveURL(/\/eventos$/, { timeout: 15000 });
  });

  test("enviar y borrar un mensaje del chat", async ({ page }) => {
    await login(page, email, password);
    await page.goto("/chat");

    const msg = `Mensaje E2E ${Date.now()}`;
    await page.getByPlaceholder("Escribe un mensaje…").fill(msg);
    await page.getByRole("button", { name: "Enviar" }).click();

    const bubble = page.locator("div.group", { hasText: msg });
    await expect(bubble).toBeVisible({ timeout: 15000 });

    // Limpieza: borra el propio mensaje
    page.on("dialog", (d) => d.accept());
    await bubble.getByTitle("Borrar").click();
    await expect(page.locator("div.group", { hasText: msg })).toHaveCount(0, { timeout: 15000 });
  });

  test("votar y cambiar el voto en una encuesta", async ({ page }) => {
    await login(page, email, password);
    await page.goto("/encuestas");

    const cards = page.locator(".card");
    test.skip((await cards.count()) === 0, "No hay encuestas creadas");

    const first = cards.first();
    const options = first.locator("button");
    test.skip((await options.count()) < 2, "La encuesta necesita al menos 2 opciones");

    await options.nth(0).click();
    await expect(first.getByText("%").first()).toBeVisible({ timeout: 15000 });
    await expect(options.nth(0).locator(".ri-check-line")).toBeVisible();

    // Cambiar el voto a la segunda opción.
    await options.nth(1).click();
    await expect(options.nth(1).locator(".ri-check-line")).toBeVisible({ timeout: 15000 });
  });

  test("el perfil tiene secciones plegables", async ({ page }) => {
    await login(page, email, password);
    await page.goto("/perfil");

    const datos = page.getByRole("button", { name: /Datos personales/ });
    await expect(datos).toBeVisible();
    await expect(datos).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByLabel("Nombre")).toHaveCount(0);

    await datos.click();
    await expect(datos).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByLabel("Nombre")).toBeVisible();
  });
});

test.describe("Flujos de administrador", () => {
  test.skip(!adminEmail || !adminPassword, "Faltan E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD");

  test("el panel de control carga", async ({ page }) => {
    await login(page, adminEmail, adminPassword);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Panel de control" })).toBeVisible({ timeout: 15000 });
  });

  test("crear y borrar una encuesta", async ({ page }) => {
    await login(page, adminEmail, adminPassword);
    await page.goto("/encuestas");

    const question = `¿E2E ${Date.now()}?`;
    await page.getByPlaceholder(/Pregunta/).fill(question);
    await page.getByPlaceholder(/Una opción por línea/).fill("Sí\nNo");
    await page.getByRole("button", { name: "Crear encuesta" }).click();

    await expect(page.getByRole("heading", { name: question })).toBeVisible({ timeout: 15000 });

    // Limpieza
    page.on("dialog", (d) => d.accept());
    await page.locator(".card", { hasText: question }).getByTitle("Eliminar encuesta").click();
    await expect(page.getByRole("heading", { name: question })).toHaveCount(0, { timeout: 15000 });
  });
});
