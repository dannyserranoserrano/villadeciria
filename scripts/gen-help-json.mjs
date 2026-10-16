// Genera assistant/data/help.json (Ayuda + Novedades de la web) para que la
// ingesta del asistente las incluya en Qdrant. Se ejecuta en `prebuild`.
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { HELP_SECTIONS, CHANGELOG } from "../src/apps/web/helpContent.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "assistant", "data");
mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, "help.json"),
  JSON.stringify({ sections: HELP_SECTIONS, changelog: CHANGELOG }, null, 2),
);
console.log("assistant/data/help.json generado");
