import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { products } from "@/data/catalog";
import { queueCandidates } from "@/data/queue-candidates";
import { isAllowedDestination } from "@/domains/affiliate/redirect";
import { parseQueueFile, serializeQueueFile, type StagingCandidate } from "@/domains/taste-gate/staging";
import { ingestTreg, type IngestContext } from "./treg-ingest";

const fixture = JSON.parse(readFileSync(path.join(import.meta.dirname, "../../../scripts/fixtures/treg-raw-candidates.example.json"), "utf8")) as {
  candidates: Record<string, unknown>[];
};

const ctx = (existing: StagingCandidate[] = [], now = new Date("2026-12-23T01:00:00Z")): IngestContext => ({
  catalog: products.map((p) => ({ slug: p.slug, name: p.name, brand: p.brand })),
  seedQueue: queueCandidates.map((c) => ({ id: c.id, name: c.name, brand: c.brand })),
  existing,
  now,
  isAllowedStoreUrl: isAllowedDestination,
});

function run(existing: StagingCandidate[] = [], now?: Date) {
  const res = ingestTreg(fixture, ctx(existing, now));
  if (!res.ok) throw new Error(res.error);
  return res;
}

describe("Treg 4-gate ingest", () => {
  it("routes every fixture candidate to exactly one outcome", () => {
    const { report } = run();
    expect(report.total).toBe(6);
    expect(report.added.map((a) => [a.id, a.status])).toEqual([
      ["treg-baseus-bowie-ma10-pro", "ready_for_review"],
      ["treg-slimkopi-diet-coffee-10-sachet", "quarantined"],
      ["treg-inoac-kasur-lipat-busa-160", "on_hold"],
    ]);
    expect(report.skippedCatalog).toEqual([{ rawId: "treg-2026w51-0004", matched: "xiaomi-smart-band-9" }]);
    expect(report.skippedQueue).toEqual([{ rawId: "treg-2026w51-0005", matched: "cand-shokz-openrun-pro-2" }]);
    expect(report.invalid).toHaveLength(1);
    expect(report.invalid[0]!.rawId).toBe("treg-2026w51-0006");
  });

  it("never auto-publishes: every item is a netizen staging candidate with a gate snapshot", () => {
    const { items } = run();
    for (const c of items) {
      expect(c.origin).toBe("netizen");
      expect(["ready_for_review", "on_hold", "quarantined"]).toContain(c.status);
      expect(Object.keys(c.ingest?.gates ?? {})).toEqual(["triangulation", "timeSpread", "regret", "tasteGate"]);
    }
  });

  it("keeps praise and the zonk counter-scrape side by side", () => {
    const strong = run().items.find((c) => c.id === "treg-baseus-bowie-ma10-pro")!;
    expect(strong.mentions.filter((m) => m.kind === "praise")).toHaveLength(5);
    expect(strong.mentions.filter((m) => m.kind === "regret")).toHaveLength(1);
    expect(strong.counterScrape?.queries).toEqual(expect.arrayContaining(["nyesel", "overrated", "rusak", "zonk"]));
    expect(Object.values(strong.ingest!.gates!).every(Boolean)).toBe(true);
  });

  it("fails gate (c) closed when the counter-scrape is missing", () => {
    const held = run().items.find((c) => c.id === "treg-inoac-kasur-lipat-busa-160")!;
    expect(held.counterScrape).toBeUndefined();
    expect(held.ingest?.gates?.regret).toBe(false);
    expect(held.status).toBe("on_hold");
  });

  it("quarantines the TikTok-only buzzer template burst", () => {
    const buzz = run().items.find((c) => c.id === "treg-slimkopi-diet-coffee-10-sachet")!;
    expect(buzz.status).toBe("quarantined");
    expect(buzz.ingest?.gates?.triangulation).toBe(false);
  });

  it("is idempotent: a re-run merges instead of duplicating and keeps firstSeenAt", () => {
    const first = run();
    const second = run(first.items, new Date("2026-12-30T01:00:00Z"));
    expect(second.items).toHaveLength(first.items.length);
    expect(second.report.added).toHaveLength(0);
    expect(second.report.merged.every((m) => m.newMentions === 0)).toBe(true);
    const c = second.items.find((x) => x.id === "treg-baseus-bowie-ma10-pro")!;
    expect(c.ingest?.runs).toBe(2);
    expect(c.ingest?.firstSeenAt).toBe("2026-12-23T01:00:00.000Z");
    expect(c.ingest?.lastSeenAt).toBe("2026-12-30T01:00:00.000Z");
  });

  it("never overwrites a Talent Pick already logged for the same product", () => {
    const base = run().items.find((c) => c.id === "treg-baseus-bowie-ma10-pro")!;
    const talentPick: StagingCandidate = { ...base, id: "talent-ole-alatas-baseus-bowie-ma10-pro", origin: "talent", talent: "ole-alatas", sourceChannel: "telegram_intake" };
    const res = run([talentPick]);
    expect(res.report.skippedQueue.some((s) => s.matched === talentPick.id)).toBe(true);
    expect(res.items.find((c) => c.id === talentPick.id)?.origin).toBe("talent");
  });

  it("drops photos from hosts outside the next/image allowlist", () => {
    const tampered = structuredClone(fixture);
    tampered.candidates[0]!.image = "https://evil.example/pixel.png";
    const res = ingestTreg(tampered, ctx());
    expect(res.ok && res.items.find((c) => c.id === "treg-baseus-bowie-ma10-pro")?.image).toBe("");
  });

  it("rejects a malformed envelope without touching the queue", () => {
    const res = ingestTreg({ version: 9, candidates: [] }, ctx());
    expect(res.ok).toBe(false);
  });

  it("round-trips through the queue file reader", () => {
    const { items } = run();
    const parsed = parseQueueFile(JSON.parse(serializeQueueFile(items, new Date())));
    expect(parsed.dropped).toEqual([]);
    expect(parsed.items).toHaveLength(items.length);
  });
});
