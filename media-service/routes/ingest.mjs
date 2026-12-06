// Reindexa la base de conocimiento del asistente (Qdrant): ejecuta la ingesta de
// assistant/ingest_knowledge.py en segundo plano. Solo el propietario.
//   POST /reindex-knowledge            -> inicia la reconstrucción (--recreate)
//   POST /reindex-knowledge?mode=append -> añade sin borrar (p. ej. al guardar)
//   GET  /reindex-knowledge/status      -> estado y salida de la última ejecución
import express from "express";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { requireOwner } from "../core.mjs";

const router = express.Router();

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SCRIPT = resolve(REPO, "assistant", "ingest_knowledge.py");
// Generar embeddings de ~400 chunks puede tardar más de 15 min en CPU.
const TIMEOUT_MINUTES = Number(process.env.REINDEX_TIMEOUT_MINUTES || 45);
const TIMEOUT_MS = TIMEOUT_MINUTES * 60 * 1000;

let job = { running: false, ok: null, startedAt: null, finishedAt: null, output: "" };

function startReindex(recreate) {
  const args = [SCRIPT, "--no-sources"];
  if (recreate) args.splice(1, 0, "--recreate");

  const startedAt = new Date().toISOString();
  job = { running: true, ok: null, startedAt, finishedAt: null, output: "Iniciando…" };

  const p = spawn("python3", args, {
    cwd: REPO,
    env: { ...process.env, PYTHONUNBUFFERED: "1" },
  });

  let buf = "";
  const append = (d) => {
    buf += d;
    job = { ...job, output: buf.slice(-4000) };
  };
  const finish = (ok, extra = "") => {
    if (!job.running) return;
    if (extra) buf += extra;
    job = {
      running: false,
      ok,
      startedAt,
      finishedAt: new Date().toISOString(),
      output: buf.slice(-4000),
    };
  };

  const timer = setTimeout(() => {
    p.kill("SIGKILL");
    finish(false, `\n[!] Tiempo máximo de reindexación alcanzado (${TIMEOUT_MINUTES} min).`);
  }, TIMEOUT_MS);

  p.stdout.on("data", append);
  p.stderr.on("data", append);
  p.on("close", (code) => {
    clearTimeout(timer);
    finish(code === 0, code === 0 ? "" : `\n[!] El proceso terminó con código ${code}.`);
  });
  p.on("error", (e) => {
    clearTimeout(timer);
    finish(false, `\n[!] ${e.message}`);
  });
}

router.post("/reindex-knowledge", requireOwner, (req, res) => {
  if (job.running) {
    return res.json({ ok: false, busy: true, output: "Ya hay una reindexación en curso." });
  }
  startReindex(req.query.mode !== "append");
  res.status(202).json({ ok: true, started: true, output: "Reindexación iniciada." });
});

router.get("/reindex-knowledge/status", requireOwner, (_req, res) => {
  res.json(job);
});

export default router;
