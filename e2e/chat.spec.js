import { test, expect } from "@playwright/test";

test.describe("Asistente IA (widget de chat)", () => {
  test("abre el chat y responde o pide la verificación de seguridad", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("chat-toggle").click();
    await expect(page.getByPlaceholder("Escribe tu pregunta...")).toBeVisible();

    const input = page.getByTestId("chat-input");
    await input.fill("¿Qué se puede ver en Ciria?");
    await input.press("Enter");

    // Sin sesión aparece la verificación de seguridad (captcha) además del saludo.
    await expect(
      page.locator('[data-testid="chat-message"][data-role="bot"]'),
    ).toHaveCount(2, { timeout: 30000 });
  });

  test("el endpoint de chat responde (n8n o respaldo)", async ({ request }) => {
    test.skip(!process.env.E2E_BASE_URL, "Requiere un despliegue real (E2E_BASE_URL)");
    // Prueba de integración directa contra los servicios del servidor.
    let ok = false;
    const bodies = [];
    for (const url of ["/api/chat-n8n", "/api/chat"]) {
      try {
        const res = await request.post(url, { data: { pregunta: "¿Qué es Ciria?" }, timeout: 30000 });
        const body = await res.json().catch(() => ({}));
        bodies.push(`${url} -> ${res.status()} ${body.respuesta ? "OK" : JSON.stringify(body).slice(0, 80)}`);
        // 403 = protegido por captcha (endpoint activo).
        if ((res.ok() && body.respuesta) || res.status() === 403) ok = true;
      } catch (e) {
        bodies.push(`${url} -> ${e.message}`);
      }
    }
    expect(ok, `Servicios de IA no disponibles:\n${bodies.join("\n")}`).toBe(true);
  });
});
