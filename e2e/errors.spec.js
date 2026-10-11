import { test, expect } from "@playwright/test";
import { collectErrors } from "./helpers.js";

const PATHS = [
  "/",
  "/galeria",
  "/mapa",
  "/informacion",
  "/servicios",
  "/actividades",
  "/legal/privacidad",
  "/eventos",
  "/login",
  "/comunidad",
  "/encuestas",
  "/vecinos",
  "/calendario",
  "/ayuda",
];

test.describe("Registro de errores", () => {
  test("no hay errores de JS navegando por toda la web", async ({ page }) => {
    const { consoleErrors, pageErrors, failedRequests } = collectErrors(page);

    for (const path of PATHS) {
      await page.goto(path);
      await page.waitForLoadState("load");
      await page.waitForTimeout(1200);
    }

    const appErrors = await page.evaluate(() => window.__appErrors || []);

    // Informe adjunto (visible en el reporte de Playwright)
    await test.info().attach("errores.json", {
      body: JSON.stringify({ appErrors, pageErrors, consoleErrors, failedRequests }, null, 2),
      contentType: "application/json",
    });

    expect(appErrors, "Errores capturados por la app (logger)").toEqual([]);
    expect(pageErrors, "Errores de página no capturados").toEqual([]);
  });
});
