#!/usr/bin/env node
/**
 * Logical backup of every public table before a bulk user cleanup or other risky data change.
 *
 * Usage:
 *   npm run db:backup
 *
 * Reads DATABASE_URL from the environment or the root .env file. Writes a timestamped JSON
 * file to backups/, which is ignored by git.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import prismaPkg from "@prisma/client";

const { PrismaClient } = prismaPkg;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadRootEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

if (!process.env.DATABASE_URL) loadRootEnv();
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required. Set it in the environment or root .env file.");
  process.exit(1);
}

function jsonReplacer(_key, value) {
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();
  return value;
}

const prisma = new PrismaClient();
try {
  const tableRows = await prisma.$queryRawUnsafe(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`,
  );
  const tableNames = tableRows.map((row) => row.table_name);
  const tables = {};
  const counts = {};

  for (const tableName of tableNames) {
    const quoted = `"${tableName.replace(/"/g, '""')}"`;
    const rows = await prisma.$queryRawUnsafe(`SELECT * FROM "public".${quoted}`);
    tables[tableName] = rows;
    counts[tableName] = rows.length;
  }

  const exportedAt = new Date().toISOString();
  const payload = JSON.stringify(
    {
      format: "prashnex-logical-backup-v1",
      exportedAt,
      tables,
      counts,
    },
    jsonReplacer,
  );
  const checksum = createHash("sha256").update(payload).digest("hex");
  const stamp = exportedAt.replace(/[:.]/g, "-");
  const outDir = path.join(ROOT, "backups");
  const outFile = path.join(outDir, `prashnex-backup-${stamp}.json`);
  await mkdir(outDir, { recursive: true });
  await writeFile(outFile, `${payload}\n`, "utf8");

  const totalRows = Object.values(counts).reduce((sum, count) => sum + count, 0);
  console.log(`Backup written: ${path.relative(ROOT, outFile)}`);
  console.log(`${tableNames.length} tables, ${totalRows} rows, ${(Buffer.byteLength(payload) / 1024).toFixed(1)} KB`);
  console.log(`SHA-256: ${checksum}`);
  for (const table of ["users", "questions", "test_attempts", "sessions"]) {
    if (table in counts) console.log(`  ${table}: ${counts[table]} rows`);
  }
} finally {
  await prisma.$disconnect();
}
