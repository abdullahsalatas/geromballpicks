/**
 * Shared IO for `.data/queue-candidates.json`, used by the Next server (staging-file.ts) AND by
 * `scripts/ingest-treg.mjs`. No `server-only` here on purpose: the Node script imports it via jiti.
 *
 * - `withQueueFileLock`: cross-process advisory lock (`<file>.lock`, O_EXCL) so an ingest run and a
 *   Telegram/admin intake write never interleave their read-modify-write cycles. Stale locks (crashed
 *   writer) are broken after LOCK_STALE_MS.
 * - `writeQueueFileAtomic`: temp file + rename, mode 0600, so readers never see a torn file.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { serializeQueueFile, type StagingCandidate } from "@/domains/taste-gate/staging";

export const LOCK_STALE_MS = 30_000;
const LOCK_WAIT_MS = 5_000;
const LOCK_POLL_MS = 40;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function withQueueFileLock<T>(file: string, fn: () => Promise<T>): Promise<T> {
  const lock = `${file}.lock`;
  await fs.mkdir(path.dirname(file), { recursive: true });
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      const handle = await fs.open(lock, "wx", 0o600);
      await handle.writeFile(`${process.pid} ${new Date().toISOString()}\n`);
      await handle.close();
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      const stat = await fs.stat(lock).catch(() => null);
      if (stat && Date.now() - stat.mtimeMs > LOCK_STALE_MS) {
        await fs.rm(lock, { force: true });
        continue;
      }
      if (Date.now() > deadline) throw new Error("queue-candidates.json sedang dikunci proses lain");
      await sleep(LOCK_POLL_MS);
    }
  }
  try {
    return await fn();
  } finally {
    await fs.rm(lock, { force: true });
  }
}

export async function writeQueueFileAtomic(file: string, items: readonly StagingCandidate[], now: Date): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${now.getTime()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  try {
    await fs.writeFile(tmp, serializeQueueFile(items, now), { encoding: "utf8", mode: 0o600 });
    await fs.rename(tmp, file);
  } catch (err) {
    await fs.rm(tmp, { force: true });
    throw err;
  }
}
