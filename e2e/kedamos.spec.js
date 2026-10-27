import { test, expect } from "@playwright/test";

test.describe("Kedamos (eventos y actividades)", () => {
  test("los eventos son públicos en solo lectura", async ({ page }) => {
    await page.goto("/eventos");
    await expect(page).toHaveURL(/\/eventos$/);
    await expect(page.getByRole("heading", { name: "AppKedamos" })).toBeVisible();
    // Crear un evento sí exige sesión.
    await page.goto("/eventos/nuevo");
    await expect(page).toHaveURL(/\/login/);
  });

  test("la lotería requiere login (anónimo redirige)", async ({ page }) => {
    await page.goto("/loteria");
    await expect(page).toHaveURL(/\/login/);
  });

  test("la página de login carga", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
  });

  test("una ruta protegida redirige al login", async ({ page }) => {
    await page.goto("/perfil");
    await expect(page).toHaveURL(/\/login/);
  });

  // Solo se ejecuta si se definen E2E_EMAIL y E2E_PASSWORD.
  test("login real y acceso al perfil", async ({ page }) => {
    const email = process.env.E2E_EMAIL;
    const password = process.env.E2E_PASSWORD;
    test.skip(!email || !password, "Faltan E2E_EMAIL / E2E_PASSWORD");

    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Contraseña").fill(password);
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page).toHaveURL("/", { timeout: 15000 });
    await page.goto("/perfil");
    await expect(page.getByRole("heading", { name: "Mi perfil" })).toBeVisible();
    await page.goto("/eventos");
    await expect(page.getByRole("heading", { name: "AppKedamos" })).toBeVisible();
  });
});
