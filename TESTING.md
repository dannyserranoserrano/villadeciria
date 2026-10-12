# Testing — VilladeciriaWeb

Batería de pruebas para verificar la web, la app Kedamos y los servicios
(asistente IA, medios/R2) **en cada cambio**.

## Capas de test

| Capa | Herramienta | Qué cubre | Comando |
| --- | --- | --- | --- |
| **Unitarios** | Vitest + Testing Library | lógica (`format`), capa de datos (`siteApi`), widgets (`WeatherWidget`) | `npm run test` |
| **E2E** | Playwright | web completa, Kedamos (login/rutas), widget de chat, **sin errores JS** | `npm run test:e2e` |
| **Smoke** | Node | Supabase (RLS pública), servicio de medios R2 y **asistente IA** (n8n + fallback) | `npm run smoke` |
| **Lint + build** | oxlint + Vite | estilo y compilación | `npm run lint` / `npm run build` |

## Pruebas de funcionamiento (QA end-to-end)

`npm run qa` (o `node scripts/qa-e2e.mjs`) crea **perfiles de prueba** (usuario, admin,
propietario), ejercita los flujos principales (actividades, eventos, reservas,
lotería, subida/borrado de imágenes en R2, encuestas y cambio de voto, chat,
borrado de cuenta) comprobando **RLS/privacidad**, y al terminar **borra todo lo
creado** (BD y R2). Imprime un informe (`14/14 correctas`).

- Requiere el `media-service` corriendo (`127.0.0.1:8100`) y las credenciales en
  `.env` y `media-service/.env` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`,
  `SUPABASE_SECRET_KEY`).
- **Crea datos reales (temporales) en producción** y los elimina al final.

Verificación rápida de todo lo que no necesita navegador:

```bash
npm run verify   # lint + unitarios
```

## Requisitos

- **Local**: usa tu Google Chrome (`channel: "chrome"`), no necesita descargas.
- **CI**: se instala Chromium con `npx playwright install --with-deps chromium`.

## Variables para E2E

| Variable | Uso |
| --- | --- |
| `E2E_BASE_URL` | Probar contra una URL ya desplegada (p. ej. `https://nueva.villadeciria.com`). Si no se define, Playwright levanta un `vite preview` local. |
| `E2E_EMAIL` / `E2E_PASSWORD` | Activan el test de **login real** (si no se definen, se omite). |
| `CI` | Desactiva el canal `chrome` y omite el test de endpoints IA locales. |

Ejemplo:

```bash
E2E_BASE_URL=https://nueva.villadeciria.com npx playwright test
E2E_EMAIL=villadeciria@gmail.com E2E_PASSWORD=xxxx npx playwright test e2e/kedamos.spec.js
```

## Log de errores

`src/lib/logger.js` captura en tiempo de ejecución:
- errores de JS (`window.onerror`),
- promesas rechazadas (`unhandledrejection`).

Se guardan en `window.__appErrors` y se imprimen como `[app-error]` en consola.
El test `e2e/errors.spec.js` navega por todas las páginas y **falla si hay
cualquier error capturado**; además adjunta un informe `errores.json` (errores de
app, de página, de consola y peticiones fallidas).

## Asistente IA

El smoke y un test E2E comprueban el asistente contra:
- `/api/chat-n8n` (webhook n8n) y
- `/api/chat` (respaldo Python).

Si el modelo o los servicios están caídos, el test **falla indicando el
detalle** (p. ej. `{"error":"'choices'"}` = modelo no disponible).

> Nota: el asistente usa **Google AI Studio** (`gemini-flash-lite-latest`) vía
> `LLM_API_KEY` en `api/chat_api.py` (antes OpenCode Zen, cuyos modelos gratuitos
> solo funcionan dentro del cliente OpenCode). El workflow de n8n debe apuntar
> al mismo proveedor desde su editor.

## CI (GitHub Actions)

`.github/workflows/ci.yml` ejecuta en cada push/PR a `main`: `npm ci`, lint,
unitarios, build, smoke y E2E (Chromium), subiendo el reporte de Playwright.

## Cómo comprobar un cambio (recomendado)

```bash
npm run lint && npm run test && npm run smoke
npx playwright test            # o E2E_BASE_URL=https://nueva.villadeciria.com npx playwright test
```
