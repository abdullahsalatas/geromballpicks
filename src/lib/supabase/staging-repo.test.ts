import { describe, expect, it } from "vitest";
import { talents as catalogTalents } from "@/data/catalog";
import { queueCandidates } from "@/data/queue-candidates";
import type { IntakeDrop } from "@/domains/intake/drop";
import { applyTalentDrop } from "@/domains/intake/telegram-intake";
import { StagingCandidateSchema, type StagingCandidate } from "@/domains/taste-gate/staging";
import { candidateToRow, rowToCandidate, StagingConflictError, SupabaseStagingRepo, type StagingRow, type StagingTablePort } from "./staging-repo";

/** In-memory stand-in for `staging_candidates` with its PK + UNIQUE(telegram_update_id). */
class MemoryTable implements StagingTablePort {
  rows = new Map<string, StagingRow>();
  inserts = 0;
  updates = 0;
  /** Simulates another instance inserting between our read and our write. */
  beforeInsert: (() => void) | null = null;

  async selectAll(limit: number) {
    return [...this.rows.values()].filter((r) => r.payload != null).slice(0, limit).map((r) => ({ id: r.id, payload: structuredClone(r.payload) }));
  }
  async insert(rows: StagingRow[]) {
    const hook = this.beforeInsert;
    this.beforeInsert = null;
    hook?.();
    const tg = new Set([...this.rows.values()].map((r) => r.telegram_update_id).filter((v) => v !== null));
    if (rows.some((r) => this.rows.has(r.id) || (r.telegram_update_id !== null && tg.has(r.telegram_update_id)))) return { conflict: true };
    for (const r of rows) this.rows.set(r.id, structuredClone(r));
    this.inserts += rows.length;
    return { conflict: false };
  }
  async update(row: StagingRow) {
    this.rows.set(row.id, structuredClone(row));
    this.updates += 1;
  }
}

const talents = catalogTalents.map((t) => ({ slug: t.slug, name: t.name }));
const drop: IntakeDrop = {
  talent: "ole-alatas",
  product: "Stanley Quencher 40oz",
  brand: "Stanley",
  category: "wellness",
  priceIdr: 749_000,
  quote: "Dibawa tiap latihan, es batu awet seharian.",
  episode: undefined,
  skipIf: undefined,
  storeUrl: undefined,
};
const tgCtx = (updateId: number) => ({ channel: "telegram_intake" as const, now: new Date("2026-12-23T03:00:00Z"), talentName: talents[0]!.name, telegramUpdateId: updateId, submittedBy: "tg:111" });

describe("staging payload round-trip", () => {
  it("candidate → row → candidate is lossless for seed and intake candidates", () => {
    const intake = applyTalentDrop([], drop, tgCtx(42)).result.candidate;
    for (const c of [...queueCandidates, intake]) {
      const row = candidateToRow(c);
      expect(row).toMatchObject({ id: c.id, name: c.name, category: c.category, price_idr: c.priceIdr, origin: c.origin, status: c.status, source_channel: c.sourceChannel });
      const back = rowToCandidate(JSON.parse(JSON.stringify(row)) as StagingRow);
      expect(back.ok && back.candidate).toEqual(StagingCandidateSchema.parse(c));
    }
    const row = candidateToRow(intake);
    expect(row).toMatchObject({ telegram_update_id: 42, submitted_by: "tg:111", talent: "ole-alatas", image: null });
  });

  it("rejects placeholder, invalid and mismatched payloads", () => {
    expect(rowToCandidate({ id: "x", payload: null }).ok).toBe(false);
    expect(rowToCandidate({ id: "x", payload: { id: "x", name: 1 } }).ok).toBe(false);
    expect(rowToCandidate({ id: "other", payload: queueCandidates[0] }).ok).toBe(false);
  });
});

describe("SupabaseStagingRepo", () => {
  it("inserts new candidates and lists them back", async () => {
    const table = new MemoryTable();
    const repo = new SupabaseStagingRepo(table);
    const res = await repo.mutate((items) => applyTalentDrop(items, drop, tgCtx(1)));
    expect(res.duplicate).toBe(false);
    expect(table.inserts).toBe(1);
    expect((await repo.list()).map((c) => c.id)).toEqual([res.candidate.id]);
  });

  it("Telegram retries are idempotent", async () => {
    const table = new MemoryTable();
    const repo = new SupabaseStagingRepo(table);
    await repo.mutate((items) => applyTalentDrop(items, drop, tgCtx(7)));
    const retry = await repo.mutate((items) => applyTalentDrop(items, drop, tgCtx(7)));
    expect(retry.duplicate).toBe(true);
    expect(table.rows.size).toBe(1);
  });

  it("recovers from a concurrent insert by re-reading (unique conflict → duplicate)", async () => {
    const table = new MemoryTable();
    const repo = new SupabaseStagingRepo(table);
    const other = applyTalentDrop([], drop, tgCtx(9)).result.candidate;
    table.beforeInsert = () => table.rows.set(other.id, candidateToRow(other));
    const res = await repo.mutate((items) => applyTalentDrop(items, drop, tgCtx(9)));
    expect(res.duplicate).toBe(true);
    expect(table.rows.size).toBe(1);
  });

  it("only writes changed rows and leaves untouched rows alone", async () => {
    const table = new MemoryTable();
    const repo = new SupabaseStagingRepo(table);
    const [a, b] = queueCandidates as [StagingCandidate, StagingCandidate];
    await repo.mutate(() => ({ items: [a, b], result: null }));
    expect(table.inserts).toBe(2);
    await repo.mutate((items) => ({ items: items.map((c) => (c.id === a.id ? { ...c, summary: "Diperbarui ingest" } : c)), result: null }));
    expect(table.updates).toBe(1);
    expect((table.rows.get(a.id)?.payload as StagingCandidate).summary).toBe("Diperbarui ingest");
    await repo.mutate(() => ({ items: null, result: null }));
    expect(table.inserts + table.updates).toBe(3);
  });

  it("gives up after a second conflict instead of overwriting", async () => {
    const table = new MemoryTable();
    table.insert = async () => ({ conflict: true });
    const repo = new SupabaseStagingRepo(table);
    await expect(repo.mutate(() => ({ items: [queueCandidates[0]!], result: null }))).rejects.toBeInstanceOf(StagingConflictError);
  });

  it("skips unreadable rows and reports them", async () => {
    const table = new MemoryTable();
    table.rows.set("rusak", { ...candidateToRow(queueCandidates[0]!), id: "rusak", payload: { id: "rusak" } });
    table.rows.set("placeholder", { ...candidateToRow(queueCandidates[0]!), id: "placeholder", payload: null });
    const reported: string[] = [];
    const repo = new SupabaseStagingRepo(table, (d) => reported.push(...d.map((x) => x.id)));
    expect(await repo.list()).toEqual([]);
    expect(reported).toEqual(["rusak"]);
  });
});
