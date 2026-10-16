// Reindexa la base de conocimiento del asistente (Qdrant): ejecuta la ingesta
// de assistant/ingest_knowledge.py. Solo el propietario.
import express from "express";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { requireOwner } from "../core.mjs";

const router = express.Router();

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SCRIPT = resolve(REPO, "assistant", "ingest_knowledge.py");

router.post("/reindex-knowledge", requireOwner, async (_req, res) => {
  try {
    const out = await new Promise((done) => {
      // --recreate: deja un conjunto limpio (sitio + eventos); sin fuentes externas.
      const p = spawn("python3", [SCRIPT, "--recreate", "--no-sources"], { cwd: REPO });
      let buf = "";
      const timer = setTimeout(() => {
        p.kill("SIGKILL");
        done("__TIMEOUT__");
      }, 150000);
      p.stdout.on("data", (d) => (buf += d));
      p.stderr.on("data", (d) => (buf += d));
      p.on("close", (code) => {
        clearTimeout(timer);
        done(`exit ${code}\n${buf}`);
      });
      p.on("error", (e) => {
        clearTimeout(timer);
        done(`error: ${e.message}`);
      });
    });
    const text = String(out);
    const ok = text.startsWith("exit 0");
    res.json({ ok, output: text.slice(-2000) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
