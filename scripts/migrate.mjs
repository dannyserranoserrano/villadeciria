#!/usr/bin/env node
// ============================================================
// Runner de migraciones de Villa de Ciria (Supabase / PostgreSQL).
//
// Aplica en orden los ficheros de `supabase/migrations/*.sql` y lleva el
// registro en la tabla `public.schema_migrations`.
//
// Uso:
//   DATABASE_URL=postgresql://... node scripts/migrate.mjs status
//   DATABASE_URL=postgresql://... node scripts/migrate.mjs up
//   DATABASE_URL=postgresql://... node scripts/migrate.mjs baseline 0000_baseline
//
// La URL de conexión (con contraseña) NUNCA se guarda en el repo.
// ============================================================
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MIGRATIONS_DIR = join(ROOT, "supabase", "migrations");

const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
const command = process.argv[2] || "status";

if (!url) {
  console.error("Falta DATABASE_URL (o SUPABASE_DB_URL).");
  console.error("Ej: DATABASE_URL='postgresql://postgres.<ref>@...pooler.supabase.com:5432/postgres?sslmode=require'");
  process.exit(1);
}

function psql(args, input) {
  const res = spawnSync("psql", ["--dbname", url, "-v", "ON_ERROR_STOP=1", "-q", ...args], {
    input,
    encoding: "utf8",
  });
  if (res.error) throw res.error;
  return res;
}

function listMigrations() {
  return readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
}

function ensureTable() {
  psql([
    "-c",
    `create table if not exists public.schema_migrations (
       version    text primary key,
       applied_at timestamptz not null default now()
     );`,
  ]);
}

function appliedVersions() {
  const res = psql(["-tAc", "select version from public.schema_migrations order by version"]);
  return new Set(
    res.stdout
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

function status() {
  ensureTable();
  const applied = appliedVersions();
  console.log("Migraciones:");
  for (const f of listMigrations()) {
    const v = f.replace(/\.sql$/, "");
    console.log(`  ${applied.has(v) ? "✓ aplicada " : "· pendiente"}  ${v}`);
  }
}

function up() {
  ensureTable();
  const applied = appliedVersions();
  const pending = listMigrations().filter((f) => !applied.has(f.replace(/\.sql$/, "")));
  if (pending.length === 0) {
    console.log("No hay migraciones pendientes.");
    return;
  }
  for (const f of pending) {
    const version = f.replace(/\.sql$/, "");
    console.log(`==> Aplicando ${version}`);
    const body = readFileSync(join(MIGRATIONS_DIR, f), "utf8");
    const sql = `${body}\n\ninsert into public.schema_migrations (version) values ('${version}') on conflict do nothing;\n`;
    const res = psql(["--single-transaction", "-f", "-"], sql);
    if (res.status !== 0) {
      console.error(res.stderr || res.stdout);
      console.error(`Fallo al aplicar ${version}. Abortando.`);
      process.exit(1);
    }
  }
  console.log("Migraciones aplicadas correctamente.");
}

function baseline() {
  const version = (process.argv[3] || "").replace(/\.sql$/, "");
  if (!version) {
    console.error("Indica la versión a marcar como aplicada. Ej: baseline 0000_baseline");
    process.exit(1);
  }
  if (!listMigrations().includes(`${version}.sql`)) {
    console.error(`No existe supabase/migrations/${version}.sql`);
    process.exit(1);
  }
  ensureTable();
  psql(["-c", `insert into public.schema_migrations (version) values ('${version}') on conflict do nothing;`]);
  console.log(`Marcada como aplicada (sin ejecutar): ${version}`);
}

const commands = { status, up, baseline };
const run = commands[command];
if (!run) {
  console.error(`Comando desconocido: ${command}. Usa: status | up | baseline <version>`);
  process.exit(1);
}
run();
