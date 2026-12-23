#!/usr/bin/env node
// Treg radar → /admin/queue ingest (CLAUDE.md §1.9, ARCHITECTURE.md §9.2).
//
//   npm run ingest:treg                       # .data/treg-raw-candidates.json → staging store
//   node scripts/ingest-treg.mjs --dry-run    # evaluate + report, write nothing
//   node scripts/ingest-treg.mjs --local      # force .data/queue-candidates.json even if Supabase is configured
//   node scripts/ingest-treg.mjs --input scripts/fixtures/treg-raw-candidates.example.json --data-dir /tmp/gp
//
// Staging store (same rule as the Next app, src/lib/supabase/config.ts): when
// NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set (shell env, or .env.local / .env),
// candidates are written to Supabase Postgres `staging_candidates`; otherwise to the local file.
//
// Every raw candidate runs through the 4 anti-over-dumping gates (src/domains/ingestion/authenticity.ts
// via treg-ingest.ts), is deduplicated against the published catalog, the seed queue and the live
// queue, and is merged into .data/queue-candidates.json. Radar-only: nothing is ever published; an
// editor must Approve/Displace in /admin/queue. Quarantined candidates are kept (with their gate
// results) so the editor can see why they were held.
//
// Exit codes: 0 ok, 1 bad input / IO error, 2 bad arguments.
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createJiti } from "jiti";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const jiti = createJiti(import.meta.url, { alias: { "@": path.join(root, "src") }, interopDefault: true });

let args;
try {
  ({ values: args } = parseArgs({
    options: {
      input: { type: "string" },
      "data-dir": { type: "string" },
      "dry-run": { type: "boolean", default: false },
      local: { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
    strict: true,
  }));
} catch (err) {
  console.error(err.message);
  process.exit(2);
}

if (args.help) {
  console.log("Usage: node scripts/ingest-treg.mjs [--input <file>] [--data-dir <dir>] [--dry-run] [--local] [--json]");
  process.exit(0);
}

// Same env files Next reads locally; real shell env always wins (loadEnvFile never overwrites).
for (const name of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(path.join(root, name));
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
}

const dataDir = path.resolve(args["data-dir"] ?? process.env.DATA_DIR ?? path.join(root, ".data"));
const inputPath = path.resolve(args.input ?? path.join(dataDir, "treg-raw-candidates.json"));
const queuePath = path.join(dataDir, "queue-candidates.json");

const [{ ingestTreg }, { parseQueueFile }, { withQueueFileLock, writeQueueFileAtomic }, { products }, { queueCandidates }, { isAllowedDestination }, { resolveStagingBackend }] =
  await Promise.all([
    jiti.import("@/domains/ingestion/treg-ingest"),
    jiti.import("@/domains/taste-gate/staging"),
    jiti.import("@/lib/store/queue-file-io"),
    jiti.import("@/data/catalog"),
    jiti.import("@/data/queue-candidates"),
    jiti.import("@/domains/affiliate/redirect"),
    jiti.import("@/lib/supabase/config"),
  ]);

const backend = resolveStagingBackend(process.env, { forceLocal: args.local });

async function supabaseRepo() {
  const [{ createClient }, { SupabaseStagingRepo, supabaseStagingPort }] = await Promise.all([
    import("@supabase/supabase-js"),
    jiti.import("@/lib/supabase/staging-repo"),
  ]);
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "x-client-info": "geromball-picks-ingest" } },
  });
  return new SupabaseStagingRepo(supabaseStagingPort(client), (dropped) =>
    console.warn(`  ! ${dropped.length} baris staging_candidates tidak valid dilewati (mis. ${dropped[0].id}: ${dropped[0].issues.join("; ")})`),
  );
}

async function readJson(file, { optional = false } = {}) {
  let text;
  try {
    text = await fs.readFile(file, "utf8");
  } catch (err) {
    if (optional && err.code === "ENOENT") return null;
    if (err.code === "ENOENT") {
      throw new Error(`${path.relative(root, file)} tidak ditemukan. Contoh format: scripts/fixtures/treg-raw-candidates.example.json`);
    }
    throw err;
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${path.relative(root, file)} bukan JSON valid: ${err.message}`);
  }
}

async function run() {
  const raw = await readJson(inputPath);
  const now = new Date();

  const runIngest = (existing) => {
    const result = ingestTreg(raw, {
      catalog: products.map((p) => ({ slug: p.slug, name: p.name, brand: p.brand })),
      seedQueue: queueCandidates.map((c) => ({ id: c.id, name: c.name, brand: c.brand })),
      existing,
      now,
      isAllowedStoreUrl: isAllowedDestination,
    });
    if (!result.ok) throw new Error(`${result.error}\n  ${result.issues.join("\n  ")}`);
    const changed = result.report.added.length + result.report.merged.length > 0;
    return { ...result, changed };
  };

  const ingestFile = async () => {
    const existingRaw = await readJson(queuePath, { optional: true });
    const { items: existing, dropped } = parseQueueFile(existingRaw ?? { items: [] });
    if (dropped.length) {
      // Never silently destroy editor data: refuse to rewrite a queue file with unreadable items.
      throw new Error(`${dropped.length} item di queue-candidates.json tidak valid (index ${dropped[0].index}: ${dropped[0].issues.join("; ")}). Perbaiki dulu sebelum ingest.`);
    }
    const result = runIngest(existing);
    if (result.changed && !args["dry-run"]) await writeQueueFileAtomic(queuePath, result.items, now);
    return result;
  };

  let result;
  if (backend === "supabase") {
    // Only new/changed rows are written (insert / update by id); unreadable rows are skipped, never overwritten.
    const repo = await supabaseRepo();
    result = args["dry-run"]
      ? runIngest(await repo.list())
      : await repo.mutate((existing) => {
          const r = runIngest(existing);
          return { items: r.changed ? r.items : null, result: r };
        });
  } else {
    result = args["dry-run"] ? await ingestFile() : await withQueueFileLock(queuePath, ingestFile);
  }
  const r = result.report;

  if (args.json) {
    console.log(JSON.stringify({ dryRun: args["dry-run"], backend, queueFile: backend === "file" ? queuePath : null, report: r }, null, 2));
    return;
  }
  const count = (status) => [...r.added, ...r.merged].filter((x) => x.status === status).length;
  const lines = [
    `Treg ingest (${r.source})${args["dry-run"] ? " [dry-run, tidak menulis]" : ""}`,
    `  input            ${path.relative(root, inputPath) || inputPath}`,
    backend === "supabase" ? "  tujuan           Supabase Postgres (staging_candidates)" : `  queue file       ${path.relative(root, queuePath) || queuePath}`,
    `  kandidat         ${r.total}`,
    `  baru             ${r.added.length}`,
    `  digabung         ${r.merged.length}`,
    `  siap review      ${count("ready_for_review")}`,
    `  tahan            ${count("on_hold")}`,
    `  karantina        ${count("quarantined")}`,
    `  skip (katalog)   ${r.skippedCatalog.length}`,
    `  skip (antrean)   ${r.skippedQueue.length}`,
    `  tidak valid      ${r.invalid.length}`,
  ];
  for (const x of r.added) lines.push(`  + ${x.id} → ${x.status}`);
  for (const x of r.merged) lines.push(`  ~ ${x.id} → ${x.status} (+${x.newMentions} mention)`);
  for (const x of r.skippedCatalog) lines.push(`  = ${x.rawId} sudah tayang sebagai ${x.matched}`);
  for (const x of r.skippedQueue) lines.push(`  = ${x.rawId} sudah di antrean: ${x.matched}`);
  for (const x of r.invalid) lines.push(`  ! #${x.index}${x.rawId ? ` ${x.rawId}` : ""}: ${x.issues.join("; ")}`);
  lines.push(result.changed && !args["dry-run"] ? "Selesai. Buka /admin/queue untuk review. Tidak ada yang tayang otomatis." : "Tidak ada perubahan ditulis.");
  console.log(lines.join("\n"));
}

run().catch((err) => {
  console.error(`ingest-treg gagal: ${err.message}`);
  process.exit(1);
});
