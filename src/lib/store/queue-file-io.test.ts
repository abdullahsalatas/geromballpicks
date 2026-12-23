import { mkdtempSync, promises as fs, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseQueueFile } from "@/domains/taste-gate/staging";
import { queueCandidates } from "@/data/queue-candidates";
import { withQueueFileLock, writeQueueFileAtomic } from "./queue-file-io";

const tmp = () => path.join(mkdtempSync(path.join(os.tmpdir(), "gp-queue-")), "queue-candidates.json");

describe("queue file IO", () => {
  it("serialises concurrent read-modify-write cycles", async () => {
    const file = tmp();
    const order: string[] = [];
    const slow = (name: string) =>
      withQueueFileLock(file, async () => {
        order.push(`${name}:start`);
        await new Promise((r) => setTimeout(r, 30));
        order.push(`${name}:end`);
      });
    await Promise.all([slow("a"), slow("b")]);
    expect(order).toEqual(["a:start", "a:end", "b:start", "b:end"]);
    await expect(fs.stat(`${file}.lock`)).rejects.toThrow();
  });

  it("breaks a stale lock left by a crashed writer", async () => {
    const file = tmp();
    writeFileSync(`${file}.lock`, "999 crashed");
    const old = new Date(Date.now() - 60_000);
    utimesSync(`${file}.lock`, old, old);
    await expect(withQueueFileLock(file, async () => "ran")).resolves.toBe("ran");
  });

  it("writes atomically with owner-only permissions and a readable envelope", async () => {
    const file = tmp();
    await writeQueueFileAtomic(file, queueCandidates.slice(0, 2), new Date("2026-12-23T00:00:00Z"));
    const stat = await fs.stat(file);
    expect(stat.mode & 0o777).toBe(0o600);
    const parsed = parseQueueFile(JSON.parse(await fs.readFile(file, "utf8")));
    expect(parsed.items.map((i) => i.id)).toEqual(queueCandidates.slice(0, 2).map((i) => i.id));
    expect((await fs.readdir(path.dirname(file))).filter((f) => f.endsWith(".tmp"))).toEqual([]);
  });
});
