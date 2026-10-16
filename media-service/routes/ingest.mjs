// Reindexa la base de conocimiento del asistente (Qdrant): ejecuta la ingesta de
// assistant/ingest_knowledge.py. Solo el propietario.
//   POST /reindex-knowledge            -> reconstruye (--recreate, limpio)
//   POST /reindex-knowledge?mode=append -> añade sin borrar (p. ej. al guardar)
import express from "express";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { requireOwner } from "../core.mjs";

const router = express.Router();

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SCRIPT = resolve(REPO, "assistant", "ingest_knowledge.py");

let running = false;

router.post("/reindex-knowledge", requireOwner, async (req, res) => {
  if (running) return res.status(409).json({ ok: false, busy: true, output: "Ya hay una reindexación en curso." });
  running = true;
  try {
    const args = [SCRIPT, "--no-sources"];
    if (req.query.mode !== "append") args.splice(1, 0, "--recreate");
    const out = await new Promise((done) => {
      const p = spawn("python3", args, { cwd: REPO });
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
    res.json({ ok: text.startsWith("exit 0"), output: text.slice(-2000) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    running = false;
  }
});

export default router;
