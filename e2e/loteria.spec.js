import { test, expect } from "@playwright/test";

test.describe("Lotería", () => {
  test("la página de lotería requiere sesión (anónimo → login)", async ({ page }) => {
    await page.goto("/loteria");
    await expect(page).toHaveURL(/\/login/);
  });

  test("«Mis loterías» requiere sesión", async ({ page }) => {
    await page.goto("/mis-loterias");
    await expect(page).toHaveURL(/\/login/);
  });

  test("la portada muestra el recuadro de fotos o los números de lotería", async ({ page }) => {
    await page.goto("/");
    const fotos = page.getByTitle("Ir a fotos");
    const loteria = page.getByText("Números de lotería");
    await expect(fotos.or(loteria)).toBeVisible();
  });
});
