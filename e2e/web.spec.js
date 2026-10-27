import { test, expect } from "@playwright/test";
import { hasLoadedImage } from "./helpers.js";

test.describe("Portada de Villa de Ciria", () => {
  test("carga el hero y las secciones", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Villa de Ciria/i })).toBeVisible();
    await expect(page.getByTestId("chat-toggle")).toBeVisible();
    await expect(page.getByText("Lugares Destacados")).toBeVisible();
    await expect(page.getByText("Galería Multimedia")).toBeVisible();
    await expect(page.getByText("Mapa Interactivo")).toBeVisible();
    await expect(page.getByText("Información de la Villa")).toBeVisible();
    await expect(page.locator("#appkedamos")).toBeVisible();
  });

  test("las imágenes llegan desde Cloudflare (dominio propio)", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("load");
    await expect.poll(() => hasLoadedImage(page, "media-img"), { timeout: 20000 }).toBe(true);
  });

  test("lugares destacados es un carrusel con flechas", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Anterior", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Siguiente", exact: true })).toBeVisible();
  });

  test("la galería multimedia es un carrusel de tarjetas", async ({ page }) => {
    await page.goto("/#galeria");
    await expect(page.getByRole("heading", { name: "Calles Empinadas" })).toBeVisible();
    const next = page.getByRole("button", { name: "Tarjeta siguiente" });
    await expect(next).toBeVisible();
    await next.click();
    await expect(page.getByRole("button", { name: "Tarjeta anterior" })).toBeVisible();
  });

  test("el mapa tiene lista de puntos y botón 360", async ({ page }) => {
    await page.goto("/#mapa");
    await expect(page.getByText("Puntos de Interés")).toBeVisible();
    await expect(page.locator('iframe[src*="google"]').first()).toBeVisible();
    await expect(page.getByRole("button", { name: /360/i })).toBeVisible();
  });

  test("el modal de la galería respeta la visibilidad de la categoría (anónimo)", async ({ page }) => {
    await page.goto("/#galeria");
    const card = page.locator(".gallery-item").first();
    await card.scrollIntoViewIfNeeded();
    const isPublic = (await card.getAttribute("data-public")) === "1";
    await card.hover();
    await card.getByRole("button", { name: "Ver más" }).click();
    if (isPublic) {
      // Categoría pública: abre el modal sin exigir sesión.
      await expect(page).toHaveURL(/#galeria/);
    } else {
      // Categoría con login requerido: redirige al login.
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("los títulos de sección usan la tipografía rústica (Pacifico)", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("#destacados h2");
    const ff = await page.evaluate(() => getComputedStyle(document.querySelector("#destacados h2")).fontFamily);
    expect(ff).toContain("Pacifico");
  });

  test("el menú de Comunidad incluye las redes sociales", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Comunidad/ }).hover();
    const header = page.locator("header");
    await expect(header.getByRole("link", { name: "Instagram" })).toBeVisible();
    await expect(header.getByRole("link", { name: "Facebook" })).toBeVisible();
    await expect(header.getByRole("link", { name: "YouTube" })).toBeVisible();
  });

  test("el enlace a Destacados lleva a la sección aunque tarde en cargar", async ({ page }) => {
    await page.goto("/#destacados");
    await expect
      .poll(() =>
        page.evaluate(() => {
          const el = document.getElementById("destacados");
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.top < window.innerHeight && r.bottom > 0;
        }),
      )
      .toBe(true);
  });

  test("el chat de la portada avisa si no estás logueado", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("No estás logueado.")).toBeVisible();
  });

  test("la imagen del día aparece en juegos y curiosidades", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Imagen del Día")).toBeVisible({ timeout: 15000 });
  });

  test("el widget del tiempo está centrado en el hero", async ({ page }) => {
    await page.goto("/");
    const w = page.getByTestId("weather-widget");
    await expect(w).toBeVisible();
    const box = await w.boundingBox();
    const viewport = page.viewportSize();
    const center = box.x + box.width / 2;
    expect(Math.abs(center - viewport.width / 2)).toBeLessThan(30);
  });

  test("las estadísticas enlazan a sus secciones", async ({ page }) => {
    await page.goto("/");
    const fotos = page.getByTitle("Ir a fotos");
    await fotos.scrollIntoViewIfNeeded();
    await fotos.click();
    await expect(page).toHaveURL(/#galeria/);
  });

  test("el contador de eventos lleva a AppKedamos", async ({ page }) => {
    await page.goto("/");
    const eventos = page.getByTitle("Ir a eventos");
    await eventos.scrollIntoViewIfNeeded();
    await eventos.click();
    await expect(page).toHaveURL(/\/eventos/);
  });

  test("el quiz y las encuestas requieren login (anónimo redirige)", async ({ page }) => {
    await page.goto("/");
    const quiz = page.getByRole("button", { name: "Jugar al quiz" });
    await quiz.scrollIntoViewIfNeeded();
    await quiz.click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("visor de fotos con flechas (logueado)", async ({ page }) => {
    const email = process.env.E2E_EMAIL;
    const password = process.env.E2E_PASSWORD;
    test.skip(!email || !password, "Faltan E2E_EMAIL / E2E_PASSWORD");

    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Contraseña").fill(password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL("/", { timeout: 15000 });

    await page.goto("/#galeria");
    const card = page.locator(".gallery-item").first();
    await card.scrollIntoViewIfNeeded();
    await card.hover();
    await card.getByRole("button", { name: "Ver más" }).click();
    await page.locator(".gallery-modal-img-wrapper").first().click();
    await expect(page.getByTestId("lightbox-prev")).toBeVisible();
    await expect(page.getByTestId("lightbox-next")).toBeVisible();
    await expect(page.getByTestId("lightbox-report")).toBeVisible();
  });

  test("actividades: se muestra tras elegir un filtro", async ({ page }) => {
    await page.goto("/#actividades");
    await expect(page.getByRole("button", { name: "Todos" })).toBeVisible();
    await expect(page.getByText("Elige una categoría")).toBeVisible();
    await page.getByRole("button", { name: "Todos" }).click();
    await expect(page.getByText("Elige una categoría")).toHaveCount(0);
  });
});

test.describe("Páginas independientes", () => {
  test("la antigua ruta /galeria redirige a la sección de la portada", async ({ page }) => {
    await page.goto("/galeria");
    await expect(page).toHaveURL(/#galeria/);
    await expect(page.getByText("Galería Multimedia")).toBeVisible();
  });
  test("la página de comunidad carga", async ({ page }) => {
    await page.goto("/comunidad");
    await expect(page.getByRole("heading", { name: "Comunidad" })).toBeVisible();
  });
  test("el manifest y los iconos están disponibles", async ({ request }) => {
    const m = await request.get("/manifest.webmanifest");
    expect(m.ok()).toBeTruthy();
    const j = await m.json();
    expect(j.name).toBe("Villa de Ciria");
    const icon = await request.get("/app-icons/icon-192.png");
    expect(icon.ok()).toBeTruthy();
    const apple = await request.get("/app-icons/icon-180.png");
    expect(apple.ok()).toBeTruthy();
  });

  test("el sitemap.xml existe y es válido", async ({ request }) => {
    const s = await request.get("/sitemap.xml");
    expect(s.ok()).toBeTruthy();
    const xml = await s.text();
    expect(xml).toContain("<urlset");
    expect(xml).toContain("https://www.villadeciria.com/");
  });

  test("vecinos es un muro sin latitud/longitud", async ({ page }) => {
    await page.goto("/vecinos");
    await expect(page.getByRole("heading", { level: 1, name: "Vecinos por el mundo" })).toBeVisible();
    await expect(page.getByPlaceholder("País")).toBeVisible();
    await expect(page.getByPlaceholder(/Latitud/i)).toHaveCount(0);
    await expect(page.getByPlaceholder(/Longitud/i)).toHaveCount(0);
  });

  test("el login permite ver la contraseña al mantener pulsado el ojo", async ({ page }) => {
    await page.goto("/login");
    const input = page.locator("#password");
    await input.fill("secreta");
    await expect(input).toHaveAttribute("type", "password");

    const btn = page.getByTestId("password-toggle");
    await btn.dispatchEvent("mousedown");
    await expect(input).toHaveAttribute("type", "text");
    await btn.dispatchEvent("mouseup");
    await expect(input).toHaveAttribute("type", "password");
  });

  test("el calendario carga con navegación de meses", async ({ page }) => {
    await page.goto("/calendario");
    await expect(page.getByRole("heading", { level: 1, name: "Calendario" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mes anterior" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mes siguiente" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /Qué pasa en/ })).toBeVisible();
  });

  test("el calendario tiene buscador de eventos", async ({ page }) => {
    await page.goto("/calendario");
    await page.getByPlaceholder("Buscar evento por nombre…").fill("zzzz-no-existe");
    await expect(page.getByText(/0 eventos que coinciden/)).toBeVisible();
  });

  test("la sección de ayuda carga (manual con capturas, guía y novedades)", async ({ page }) => {
    await page.goto("/ayuda");
    await expect(page.getByRole("heading", { level: 1, name: "Ayuda" })).toBeVisible();
    // Manual por defecto, con capturas reales. Los apartados empiezan
    // plegados, así que hay que abrir el primero para ver su captura.
    await expect(page.getByText("Primeros pasos")).toBeVisible();
    await page.getByRole("button", { name: /Primeros pasos/ }).click();
    await expect(page.locator('img[alt^="Captura:"]').first()).toBeVisible();
    // Guía
    await page.getByTestId("help-tab-guia").click();
    await expect(page.getByText("AppKedamos (eventos)")).toBeVisible();
    // Novedades
    await page.getByTestId("help-tab-novedades").click();
    await expect(page.getByText("Verificación en dos pasos")).toBeVisible();
  });

  test("la página legal carga", async ({ page }) => {
    await page.goto("/legal/privacidad");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("el aviso legal de lotería y pagos carga", async ({ page }) => {
    await page.goto("/legal/loteria");
    await expect(page.getByRole("heading", { level: 1, name: /Lotería y pagos/i })).toBeVisible();
    await expect(page.getByText(/no recoge/i).first()).toBeVisible();
  });
});
