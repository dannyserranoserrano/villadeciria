import { test, expect } from "@playwright/test";

test.describe("Asistente IA (widget de chat)", () => {
  test("abre, envía una pregunta y recibe respuesta", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("chat-toggle").click();
    await expect(page.getByPlaceholder("Escribe tu pregunta...")).toBeVisible();

    const input = page.getByTestId("chat-input");
    await input.fill("¿Qué se puede ver en Ciria?");
    await input.press("Enter");

    await expect(
      page.getByTestId("chat-message").filter({ hasText: "¿Qué se puede ver en Ciria?" }),
    ).toBeVisible();

    // Debe aparecer una segunda respuesta del bot (además del mensaje de bienvenida)
    await expect(
      page.locator('[data-testid="chat-message"][data-role="bot"]'),
    ).toHaveCount(2, { timeout: 30000 });
  });

  test("el endpoint de chat responde (n8n o respaldo)", async ({ request }) => {
    test.skip(!!process.env.CI, "Servicios de IA locales no disponibles en CI");
    // Prueba de integración directa contra los servicios del servidor.
    let ok = false;
    const bodies = [];
    for (const url of ["/api/chat-n8n", "/api/chat"]) {
      try {
        const res = await request.post(url, { data: { pregunta: "¿Qué es Ciria?" }, timeout: 30000 });
        const body = await res.json().catch(() => ({}));
        bodies.push(`${url} -> ${res.status()} ${body.respuesta ? "OK" : JSON.stringify(body).slice(0, 80)}`);
        if (res.ok() && body.respuesta) ok = true;
      } catch (e) {
        bodies.push(`${url} -> ${e.message}`);
      }
    }
    // Si ninguno responde, deja constancia con el detalle
    expect(ok, `Servicios de IA no disponibles:\n${bodies.join("\n")}`).toBe(true);
  });
});
