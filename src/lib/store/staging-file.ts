import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { parseQueueFile, type StagingCandidate } from "@/domains/taste-gate/staging";
import { env } from "@/lib/env";
import { log } from "@/lib/log";
import { withQueueFileLock, writeQueueFileAtomic } from "./queue-file-io";

/**
 * Live staging queue: `.data/queue-candidates.json` (or `$DATA_DIR/queue-candidates.json`).
 * Written by scripts/ingest-treg.mjs and by Talent intake; read by /admin/queue and /api/admin/queue.
 *
 * Writes are serialised in-process, guarded by a cross-process lock file shared with the ingest
 * script, and land atomically (temp file + rename), so readers never see a torn file. Single-node
 * only: on a read-only or multi-instance host, intake returns 503 instead of pretending to save.
 */
export const QUEUE_FILE_NAME = "queue-candidates.json";

export function queueFilePath(): string {
  return path.join(env().DATA_DIR ?? path.join(process.cwd(), ".data"), QUEUE_FILE_NAME);
}

let cache: { mtimeMs: number; items: StagingCandidate[] } | null = null;

async function readFresh(file: string): Promise<StagingCandidate[]> {
  let stat;
  try {
    stat = await fs.stat(file);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") log("warn", "staging.stat_failed", { code: (err as NodeJS.ErrnoException).code });
    cache = null;
    return [];
  }
  if (cache && cache.mtimeMs === stat.mtimeMs) return cache.items;
  let raw: unknown;
  try {
    raw = JSON.parse(await fs.readFile(file, "utf8"));
  } catch (err) {
    log("error", "staging.unreadable", { error: (err as Error).message });
    return cache?.items ?? [];
  }
  const { items, dropped } = parseQueueFile(raw);
  if (dropped.length) log("warn", "staging.dropped_items", { count: dropped.length, first: dropped[0] });
  cache = { mtimeMs: stat.mtimeMs, items };
  return items;
}

export function readLiveCandidates(): Promise<StagingCandidate[]> {
  return readFresh(queueFilePath());
}

let chain: Promise<unknown> = Promise.resolve();

/**
 * Read-modify-write under an in-process lock. `fn` returns the next item list (or null for no
 * change) plus a result. Throws when the file cannot be written; callers turn that into a 503.
 */
export function mutateLiveCandidates<T>(fn: (items: StagingCandidate[]) => { items: StagingCandidate[] | null; result: T }): Promise<T> {
  const run = chain.then(() => {
    const file = queueFilePath();
    return withQueueFileLock(file, async () => {
      cache = null; // always mutate the on-disk truth (the ingest script may have written meanwhile)
      const current = await readFresh(file);
      const { items, result } = fn([...current]);
      if (items) {
        await writeQueueFileAtomic(file, items, new Date());
        cache = null;
      }
      return result;
    });
  });
  chain = run.catch(() => undefined);
  return run;
}
