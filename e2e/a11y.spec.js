import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Auditoría automática de accesibilidad (axe) en las páginas públicas.
const PAGES = [
  "/",
  "/calendario",
  "/comunidad",
  "/eventos",
  "/ayuda",
  "/sugerencias",
  "/vecinos",
  "/login",
  "/registro",
];

for (const path of PAGES) {
  test(`sin violaciones graves de accesibilidad en ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("load").catch(() => {});
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(
      serious,
      JSON.stringify(
        serious.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => ({ target: n.target, html: (n.html || "").slice(0, 160) })).slice(0, 5),
        })),
        null,
        2,
      ),
    ).toEqual([]);
  });
}
