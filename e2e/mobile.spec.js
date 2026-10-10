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

  test("el menú móvil bloquea el scroll de la página y scrollea por sí mismo", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await page.goto("/");
    await page.getByRole("button", { name: "Menú" }).click();
    const menu = page.getByTestId("mobile-menu");
    await expect(menu).toBeVisible();
    // El body queda bloqueado mientras el menú está abierto.
    expect(await page.evaluate(() => getComputedStyle(document.body).overflowY)).toBe("hidden");
    // El propio menú tiene scroll interno (no desplaza la página de debajo).
    const { scrollTop, canScroll } = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="mobile-menu"]');
      el.scrollTop = el.scrollHeight;
      return { scrollTop: el.scrollTop, canScroll: el.scrollHeight > el.clientHeight };
    });
    expect(canScroll).toBe(true);
    expect(scrollTop).toBeGreaterThan(0);
  });

  test("las secciones van más compactas en móvil", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("#destacados");
    const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById("destacados")).paddingTop));
    // py-12 = 48px en móvil (frente a 80px en escritorio).
    expect(pad).toBeLessThanOrEqual(50);
  });

  test("la portada y el hero son legibles", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Villa de Ciria/i })).toBeVisible();
    await expect(page.getByRole("button", { name: "Explorar Ahora" })).toBeVisible();
  });

  test("el carrusel muestra una diapositiva a la vez", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Lugares Destacados" })).toBeVisible();
    await page.waitForSelector('#destacados [style*="translateX"]', { timeout: 15000 });
    const info = await page.evaluate(() => {
      const track = document.querySelector('#destacados [style*="translateX"]');
      if (!track) return null;
      const slide = track.firstElementChild;
      const parent = track.parentElement;
      return {
        slide: slide.getBoundingClientRect().width,
        parent: parent.getBoundingClientRect().width,
      };
    });
    expect(info).not.toBeNull();
    expect(Math.abs(info.slide - info.parent)).toBeLessThan(3);
  });

  test("el login es usable en móvil", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Entrar", exact: true })).toBeVisible();
  });
});
