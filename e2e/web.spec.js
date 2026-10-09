import { test, expect } from "@playwright/test";
import { hasLoadedImage } from "./helpers.js";

test.describe("Web de Villa de Ciria", () => {
  test("la portada carga con el título y el asistente", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Villa de Ciria" })).toBeVisible();
    await expect(page.getByTestId("chat-toggle")).toBeVisible();
    await expect(page.getByText("Próximos eventos")).toBeVisible();
  });

  test("las imágenes llegan desde Cloudflare R2", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("load");
    await expect
      .poll(() => hasLoadedImage(page, "r2.dev"), { timeout: 20000 })
      .toBe(true);
  });

  test("galería muestra imágenes y vídeos de YouTube", async ({ page }) => {
    await page.goto("/galeria");
    await expect(page.getByRole("heading", { name: "Galería" })).toBeVisible();
    await expect.poll(() => hasLoadedImage(page, "r2.dev"), { timeout: 20000 }).toBe(true);
    await expect(page.getByRole("heading", { name: "Vídeos" })).toBeVisible();
    await expect(page.locator('img[src*="img.youtube.com"]').first()).toBeVisible();
  });

  test("información muestra secciones", async ({ page }) => {
    await page.goto("/informacion");
    await expect(page.getByRole("heading", { name: "Información" })).toBeVisible();
  });

  test("actividades muestra categorías y filtros", async ({ page }) => {
    await page.goto("/actividades");
    await expect(page.getByRole("heading", { name: "Actividades" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^senderismo$/i })).toBeVisible();
  });

  test("mapa carga un iframe de Google Maps", async ({ page }) => {
    await page.goto("/mapa");
    await expect(page.getByRole("heading", { name: "Mapa" })).toBeVisible();
    await expect(page.locator('iframe[src*="google"]').first()).toBeVisible();
  });

  test("página legal carga", async ({ page }) => {
    await page.goto("/legal/privacidad");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
