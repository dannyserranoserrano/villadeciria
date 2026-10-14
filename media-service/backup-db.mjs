// ============================================================
// Copia de seguridad de la base de datos → Cloudflare R2.
// Usa pg_dump (formato custom) y sube el volcado a `backups/`.
// ============================================================
import "dotenv/config";
import { spawn } from "node:child_process";
import { S3Client, PutObjectCommand, ListObjectsV2Command, DeleteObjectCommand } from "@aws-sdk/client-s3";

const { DATABASE_URL, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;

function pgDump(url) {
  return new Promise((resolve, reject) => {
    const p = spawn("pg_dump", [url, "-Fc", "--no-owner", "--no-acl"]);
    const chunks = [];
    let err = "";
    p.stdout.on("data", (c) => chunks.push(c));
    p.stderr.on("data", (c) => (err += c.toString()));
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error("pg_dump: " + err.slice(0, 200)))));
  });
}

// Hace la copia y la sube a R2. Devuelve { key, bytes }.
export async function backupDatabase() {
  if (!DATABASE_URL) throw new Error("Falta DATABASE_URL en el entorno");
  const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  });
  const buf = await pgDump(DATABASE_URL);
  const key = `backups/${new Date().toISOString().slice(0, 10)}.dump`;
  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: buf,
      ContentType: "application/octet-stream",
    }),
  );
  // Conserva las 8 copias más recientes.
  try {
    const list = await s3.send(new ListObjectsV2Command({ Bucket: R2_BUCKET, Prefix: "backups/" }));
    const items = (list.Contents || []).sort((a, b) => (a.Key < b.Key ? 1 : -1));
    for (const old of items.slice(8)) {
      await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: old.Key }));
    }
  } catch {
    /* ignore */
  }
  return { key, bytes: buf.length };
}
