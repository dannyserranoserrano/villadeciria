// Recoge errores de consola, errores de página y peticiones fallidas.
export function collectErrors(page) {
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("requestfailed", (req) => {
    const url = req.url();
    // Ignora ruido de terceros/analytics
    if (url.includes("matomo")) return;
    failedRequests.push(`${req.method()} ${url} :: ${req.failure()?.errorText}`);
  });

  return { consoleErrors, pageErrors, failedRequests };
}

// Comprueba que al menos una imagen con el prefijo dado se ha cargado de verdad.
export async function hasLoadedImage(page, srcIncludes) {
  return page.evaluate((needle) => {
    const imgs = Array.from(document.images);
    return imgs.some((img) => img.src.includes(needle) && img.naturalWidth > 0);
  }, srcIncludes);
}

// Inicia sesión con email/contraseña y espera a salir de /login.
export async function login(page, email, password) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15000 });
}
