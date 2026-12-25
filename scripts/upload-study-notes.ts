/**
 * Upload the study-notes catalog to the public Supabase Storage bucket `study-notes`.
 *
 * Usage:
 *   set -a; source .env; set +a; npx tsx scripts/upload-study-notes.ts
 *
 * The script is idempotent: it upserts each object by its storagePath.
 */
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { studyNotesForExam } from "../apps/web/src/lib/study-notes";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUCKET = "study-notes";
const MAX_BYTES = 50 * 1024 * 1024;
const CONCURRENCY = 3;

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceKey) {
  console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  process.exit(1);
}

interface Job {
  sourceFile: string;
  storagePath: string;
  examSlug: string;
}

const jobs: Job[] = [];
for (const examSlug of ["computer-engineering", "nec-license", "loksewa", "toefl", "gre"]) {
  for (const note of studyNotesForExam(examSlug)) {
    jobs.push({ sourceFile: note.sourceFile, storagePath: note.storagePath, examSlug });
  }
}

const seen = new Set<string>();
const uniqueJobs = jobs.filter((job) => {
  if (seen.has(job.storagePath)) return false;
  seen.add(job.storagePath);
  return true;
});

let uploaded = 0;
let skipped = 0;
let failed = 0;
let uploadedBytes = 0;
const errors: string[] = [];

async function upload(job: Job): Promise<void> {
  const source = path.join(ROOT, job.sourceFile);
  let fileStat;
  try {
    fileStat = await stat(source);
  } catch {
    skipped += 1;
    errors.push(`MISSING ${job.sourceFile}`);
    return;
  }
  if (fileStat.size > MAX_BYTES) {
    skipped += 1;
    errors.push(`TOO LARGE ${job.sourceFile} (${(fileStat.size / 1024 / 1024).toFixed(1)} MB)`);
    return;
  }
  const publicUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${encodeURI(job.storagePath)}`;
  const existing = await fetch(publicUrl, { method: "HEAD" }).catch(() => null);
  if (existing?.ok && process.env.REUPLOAD_NOTES !== "1") {
    skipped += 1;
    console.log(`SKIP existing  ${job.storagePath}`);
    return;
  }
  const body = await readFile(source);
  const response = await fetch(
    `${supabaseUrl}/storage/v1/object/${BUCKET}/${encodeURI(job.storagePath)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey as string,
        "Content-Type": "application/pdf",
        "Cache-Control": "public, max-age=31536000, immutable",
        "x-upsert": "true",
      },
      body,
    },
  );
  if (!response.ok) {
    failed += 1;
    const text = await response.text().catch(() => "");
    errors.push(`FAILED ${job.storagePath} [${response.status}] ${text.slice(0, 200)}`);
    return;
  }
  uploaded += 1;
  uploadedBytes += fileStat.size;
  console.log(`OK ${(fileStat.size / 1024 / 1024).toFixed(1).padStart(6)} MB  ${job.storagePath}`);
}

let cursor = 0;
async function worker(): Promise<void> {
  while (cursor < uniqueJobs.length) {
    const job = uniqueJobs[cursor];
    cursor += 1;
    await upload(job);
  }
}

async function main(): Promise<void> {
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  console.log(
    `\nDone: ${uploaded} uploaded (${(uploadedBytes / 1024 / 1024).toFixed(1)} MB), ${skipped} skipped, ${failed} failed.`,
  );
  if (errors.length > 0) {
    console.log(errors.join("\n"));
    process.exitCode = failed > 0 ? 1 : 0;
  }
}

void main();
