// ============================================================
// Villa de Ciria — bot de operaciones por Telegram.
// Escucha mensajes del propietario y ejecuta comandos acotados y seguros
// (estado, logs, git, tests, backup, deploy, reindex…). NO usa shell; /deploy
// usa un wrapper root-owned con sudo sin contraseña (villadeciria-publish).
//
// Requiere: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (propietario) y, para los
// comandos sensibles, TELEGRAM_BOT_PASSPHRASE.
// ============================================================
import "dotenv/config";
import dns from "node:dns";
import { execFile } from "node:child_process";

// La máquina no tiene IPv6 de salida; evita que fetch intente AAAA primero.
dns.setDefaultResultOrder("ipv4first");
import { promisify } from "node:util";
import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const exec = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "..");

const {
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID,
  TELEGRAM_BOT_PASSPHRASE,
  VISION_API_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  VISION_API_KEY,
  VISION_MODEL = "gemini-flash-lite-latest",
} = process.env;

if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
  console.error("Faltan TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID");
  process.exit(1);
}

const API = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;
const OWNER = String(TELEGRAM_CHAT_ID);
const PETICIONES = join(HERE, ".peticiones.log");

// Servicios que se pueden consultar o reiniciar.
const SERVICES = [
  "villadeciria-media",
  "villadeciria-notify",
  "villadeciria-telegram",
  "chat-api",
  "gastocontrol-ocr",
  "apache2",
  "n8n",
];

// Comandos que requieren desbloqueo con /clave (si hay frase configurada).
const SENSITIVE = new Set(["deploy", "reindex", "reiniciar", "pull", "backup"]);

let unlockedUntil = 0;
const isUnlocked = () => Date.now() < unlockedUntil;

// Rate limit simple: máx. 15 mensajes por minuto.
const hits = [];
const rateOk = () => {
  const now = Date.now();
  while (hits.length && now - hits[0] > 60000) hits.shift();
  if (hits.length >= 15) return false;
  hits.push(now);
  return true;
};

async function send(text) {
  try {
    await fetch(`${API}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: OWNER,
        text: String(text).slice(0, 4000),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
  } catch (e) {
    console.error("send:", e.message);
  }
}

// Ejecuta un binario (sin shell). Devuelve { ok, out }.
async function run(cmd, args, { timeout = 60000, cwd = REPO } = {}) {
  try {
    const { stdout, stderr } = await exec(cmd, args, { cwd, timeout, maxBuffer: 1024 * 1024 });
    return { ok: true, out: (stdout || stderr || "").trim() };
  } catch (e) {
    const out = [e.stdout, e.stderr, e.message].filter(Boolean).join("\n").trim();
    return { ok: false, out };
  }
}

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const cut = (s, n = 3500) => (String(s).length > n ? String(s).slice(0, n) + "\n… (recortado)" : String(s));

const HELP = `<b>🤖 Bot de operaciones — Villa de Ciria</b>

Comandos disponibles:

<b>Información</b>
• /estado — estado de servicios, web y disco
• /logs &lt;servicio&gt; [n] — últimas líneas (por defecto 20)
• /git — estado del repositorio y últimos commits
• /pregunta &lt;texto&gt; — pregunta a la IA (solo informa, no toca nada)

<b>Acciones</b>
• /tests — lint + tests unitarios
• /build — compila la web
• /backup — copia de seguridad de la BD a R2 🔒
• /pull — actualiza el repo (git pull) 🔒
• /deploy — publica la web (wrapper seguro) 🔒
• /prod — instrucciones del despliegue completo manual
• /reindex — reindexa la base del asistente 🔒
• /reiniciar &lt;servicio&gt; — reinicia un servicio 🔒

<b>Peticiones</b>
• /solicitar &lt;texto&gt; — guarda una petición de cambio

🔒 = requiere desbloquear con <code>/clave &lt;frase&gt;</code> (válido 20 min).

Servicios: ${SERVICES.join(", ")}`;

// ---- Comandos ----

async function cmdEstado() {
  const checks = await Promise.all(
    SERVICES.map(async (s) => {
      const r = await run("systemctl", ["is-active", s]);
      return `${r.out === "active" ? "🟢" : "🔴"} ${s}: ${r.out || "?"}`;
    }),
  );
  const docker = await run("docker", ["ps", "--format", "{{.Names}}: {{.Status}}"]);
  const disk = await run("df", ["-h", "/"]);
  const up = await run("uptime", []);
  const commit = await run("git", ["log", "-1", "--format=%h %ad %s", "--date=short"]);
  const health = await run("curl", ["-s", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "5", "http://127.0.0.1:8100/health"]);
  return (
    `<b>📊 Estado del sistema</b>\n\n<b>Servicios</b>\n${checks.join("\n")}\n\n` +
    `<b>Contenedores</b>\n${esc(cut(docker.out, 600))}\n\n` +
    `<b>Media (/health)</b>: ${health.out === "200" ? "🟢 OK" : "🔴 " + health.out}\n\n` +
    `<b>Disco</b>\n${esc(cut(disk.out, 400))}\n\n` +
    `<b>Uptime</b>: ${esc(up.out)}\n\n` +
    `<b>Último commit</b>: ${esc(commit.out)}`
  );
}

async function cmdLogs(args) {
  const svc = (args[0] || "").replace(/[^a-z0-9_.-]/gi, "");
  const n = Math.min(Math.max(Number(args[1]) || 20, 1), 200);
  if (!svc) return "Uso: /logs &lt;servicio&gt; [n]. Servicios: " + SERVICES.join(", ");
  if (!SERVICES.includes(svc)) return "Servicio no permitido. Usa: " + SERVICES.join(", ");
  const r = await run("journalctl", ["-u", svc, "-n", String(n), "--no-pager"]);
  return `<b>📜 Logs de ${svc} (${n})</b>\n<pre>${esc(cut(r.out))}</pre>`;
}

async function cmdGit() {
  const status = await run("git", ["status", "-sb"]);
  const log = await run("git", ["log", "-8", "--format=%h %ad %s", "--date=short"]);
  return `<b>🌿 Repositorio</b>\n<pre>${esc(cut(status.out, 1200))}</pre>\n<b>Últimos commits</b>\n<pre>${esc(cut(log.out, 1500))}</pre>`;
}

async function cmdTests() {
  await send("⏳ Ejecutando lint y tests…");
  const lint = await run("npm", ["run", "lint"], { timeout: 120000 });
  const test = await run("npm", ["run", "test"], { timeout: 180000 });
  return (
    `<b>🧪 Pruebas</b>\n\n<b>Lint</b>: ${lint.ok ? "🟢 OK" : "🔴 error"}\n<pre>${esc(cut(lint.out.split("\n").slice(-4).join("\n"), 500))}</pre>\n\n` +
    `<b>Tests</b>: ${test.ok ? "🟢 OK" : "🔴 error"}\n<pre>${esc(cut(test.out.split("\n").slice(-8).join("\n"), 900))}</pre>`
  );
}

async function cmdBuild() {
  await send("⏳ Compilando la web…");
  const r = await run("npm", ["run", "build"], { timeout: 180000 });
  return r.ok ? "🟢 Build correcto." : `<b>🔴 Build falló</b>\n<pre>${esc(cut(r.out))}</pre>`;
}

async function cmdBackup() {
  await send("⏳ Copia de seguridad de la BD…");
  const r = await run("node", ["backup-db.mjs"], { timeout: 300000, cwd: HERE });
  return r.ok ? `<b>🟢 Copia hecha</b>\n<pre>${esc(cut(r.out, 800))}</pre>` : `<b>🔴 Falló la copia</b>\n<pre>${esc(cut(r.out))}</pre>`;
}

async function cmdPull() {
  const r = await run("git", ["pull", "--ff-only"], { timeout: 60000 });
  return r.ok ? `<b>🟢 Repo actualizado</b>\n<pre>${esc(cut(r.out, 800))}</pre>` : `<b>🔴 git pull falló</b>\n<pre>${esc(cut(r.out))}</pre>`;
}

async function cmdDeploy() {
  await send("⏳ Publicando la web…");
  const r = await run("sudo", ["-n", "/usr/local/sbin/villadeciria-publish"], { timeout: 300000 });
  if (!r.ok && /password|terminal|authentication|interactive|not allowed|no tty/i.test(r.out)) {
    return (
      "<b>🔴 /deploy necesita el wrapper de publicación.</b>\n\n" +
      "Instálalo una vez:\n" +
      "<pre>sudo install -m 0755 -o root -g root deploy/publish-root.sh /usr/local/sbin/villadeciria-publish\n" +
      "sudo install -m 0440 deploy/sudoers-villadeciria-deploy /etc/sudoers.d/villadeciria-deploy\n" +
      "sudo visudo -c</pre>"
    );
  }
  return r.ok
    ? "🟢 Web publicada."
    : `<b>🔴 Deploy falló</b>\n<pre>${esc(cut(r.out))}</pre>`;
}

async function cmdProd() {
  return (
    "<b>ℹ️ Despliegue completo manual</b>\n\n" +
    "Por seguridad, el despliegue que modifica Apache/systemd no se ejecuta desde Telegram.\n" +
    "En el servidor:\n" +
    "<pre>cd /home/chronosdrift01/Documents/github/VilladeciriaWeb\n./deploy/prod.sh</pre>\n" +
    "Desde Telegram puedes publicar solo la web con /deploy."
  );
}

async function cmdReindex() {
  await send("⏳ Reindexando el asistente… (puede tardar varios minutos)");
  const r = await run("python3", ["assistant/ingest_knowledge.py", "--recreate", "--no-sources"], {
    timeout: 900000,
  });
  return r.ok
    ? `<b>🟢 Asistente reindexado</b>\n<pre>${esc(cut(r.out.split("\n").slice(-6).join("\n"), 1500))}</pre>`
    : `<b>🔴 Reindexación falló</b>\n<pre>${esc(cut(r.out))}</pre>`;
}

async function cmdReiniciar(args) {
  const svc = (args[0] || "").replace(/[^a-z0-9_.-]/gi, "");
  if (!SERVICES.includes(svc)) return "Uso: /reiniciar &lt;servicio&gt;. Servicios: " + SERVICES.join(", ");
  const r = await run("systemctl", ["restart", svc], { timeout: 30000 });
  return r.ok ? `🟢 ${svc} reiniciado.` : `<b>🔴 No se pudo reiniciar ${svc}</b>\n<pre>${esc(cut(r.out))}</pre>`;
}

async function cmdPregunta(text) {
  if (!VISION_API_KEY) return "La IA no está configurada.";
  if (!text) return "Uso: /pregunta &lt;texto&gt;";
  try {
    const r = await fetch(VISION_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${VISION_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: VISION_MODEL,
        max_tokens: 600,
        messages: [
          {
            role: "system",
            content:
              "Eres el asistente técnico de la web de Villa de Ciria (Vite+React, Supabase, media-service Node, Apache). " +
              "Respondes en español, claro y breve. Solo informas y propones; no ejecutas cambios.",
          },
          { role: "user", content: text },
        ],
      }),
    });
    const d = await r.json();
    const answer = String(d.choices?.[0]?.message?.content || "").trim();
    return answer ? `<b>💬 Respuesta</b>\n${esc(answer)}` : "No he podido responder.";
  } catch (e) {
    return "Error consultando la IA: " + esc(e.message);
  }
}

async function cmdSolicitar(text) {
  if (!text) return "Uso: /solicitar &lt;texto&gt;";
  try {
    appendFileSync(PETICIONES, `${new Date().toISOString()}\t${text}\n`);
  } catch (e) {
    return "No se pudo guardar: " + esc(e.message);
  }
  return `📝 Petición guardada:\n<i>${esc(text)}</i>\n\nQueda anotada para aplicarla. (El bot aún no modifica código por sí solo.)`;
}

// ---- Enrutado ----

async function handle(text) {
  const trimmed = text.trim();
  if (!trimmed.startsWith("/")) {
    // Mensaje suelto: lo trata como pregunta a la IA.
    return cmdPregunta(trimmed);
  }
  const [rawCmd, ...args] = trimmed.split(/\s+/);
  const cmd = rawCmd.slice(1).replace(/@.*$/, "").toLowerCase();
  const rest = trimmed.slice(rawCmd.length).trim();

  if (cmd === "ayuda" || cmd === "start" || cmd === "help") return HELP;

  if (cmd === "clave") {
    if (!TELEGRAM_BOT_PASSPHRASE) return "No hay frase configurada (TELEGRAM_BOT_PASSPHRASE).";
    if (rest === TELEGRAM_BOT_PASSPHRASE) {
      unlockedUntil = Date.now() + 20 * 60000;
      return "🔓 Desbloqueado 20 minutos.";
    }
    return "🔒 Frase incorrecta.";
  }

  if (SENSITIVE.has(cmd) && TELEGRAM_BOT_PASSPHRASE && !isUnlocked()) {
    return "🔒 Este comando está bloqueado. Usa primero <code>/clave &lt;frase&gt;</code>.";
  }

  switch (cmd) {
    case "estado":
      return cmdEstado();
    case "logs":
      return cmdLogs(args);
    case "git":
      return cmdGit();
    case "tests":
      return cmdTests();
    case "build":
      return cmdBuild();
    case "backup":
      return cmdBackup();
    case "pull":
      return cmdPull();
    case "deploy":
      return cmdDeploy();
    case "prod":
      return cmdProd();
    case "reindex":
      return cmdReindex();
    case "reiniciar":
      return cmdReiniciar(args);
    case "pregunta":
      return cmdPregunta(rest);
    case "solicitar":
      return cmdSolicitar(rest);
    default:
      return `Comando no reconocido: <code>/${cmd}</code>\n\n${HELP}`;
  }
}

// ---- Bucle de long polling ----

let offset = 0;
let pollFailures = 0;

async function poll() {
  // Arranca desde el último update para no reejecutar mensajes antiguos.
  try {
    const r = await fetch(`${API}/getUpdates?offset=-1&limit=1`);
    const d = await r.json();
    const last = d?.result?.[0]?.update_id;
    if (last) offset = last + 1;
  } catch {
    /* ignore */
  }

  for (;;) {
    try {
      const r = await fetch(`${API}/getUpdates?offset=${offset}&timeout=30`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      pollFailures = 0;
      for (const u of d?.result || []) {
        offset = u.update_id + 1;
        const msg = u.message || u.edited_message;
        if (!msg?.text) continue;
        if (String(msg.chat?.id) !== OWNER) {
          console.warn(`Ignorado mensaje de chat ${msg.chat?.id}`);
          continue;
        }
        if (!rateOk()) {
          await send("⏳ Demasiadas solicitudes, espera un momento.");
          continue;
        }
        try {
          const reply = await handle(msg.text);
          if (reply) await send(reply);
        } catch (e) {
          await send("⚠️ Error: " + esc(e.message));
        }
      }
    } catch (e) {
      // Los cierres del long polling de Telegram son normales; reintentar con
      // backoff y no llenar el journal de errores.
      pollFailures += 1;
      const cause = e?.cause?.code || e?.cause?.message || e?.message || "error";
      if (pollFailures === 1 || pollFailures % 10 === 0) {
        console.warn(`poll: reintentando (${pollFailures}): ${cause}`);
      }
      await new Promise((r) => setTimeout(r, Math.min(30000, 1000 * pollFailures)));
    }
  }
}

send(`🤖 Bot de operaciones conectado.\nEscribe /ayuda para ver los comandos.`).then(poll);
