import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } }); // iPhone 12

const PATHS = ["/", "/#galeria", "/#mapa", "/#informacion", "/#servicios", "/#actividades", "/login"];

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
}

test.describe("Móvil (390px)", () => {
  test("sin desbordamiento horizontal", async ({ page }) => {
    for (const p of PATHS) {
      await page.goto(p);
      await page.waitForLoadState("load");
      await page.waitForTimeout(400);
      expect(await noHorizontalOverflow(page), `Desbordamiento horizontal en ${p}`).toBe(true);
    }
  });

  test("el menú móvil abre y muestra AppKedamos", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menú" }).click();
    await expect(page.getByText("AppKedamos").last()).toBeVisible();
    await expect(page.getByRole("link", { name: "Galería" }).last()).toBeVisible();
  });

  test("la portada y el hero son legibles", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Villa de Ciria/i })).toBeVisible();
    await expect(page.getByRole("button", { name: "Explorar Ahora" })).toBeVisible();
  });

  test("el login es usable en móvil", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  });
});
