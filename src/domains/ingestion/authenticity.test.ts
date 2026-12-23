import { describe, expect, it } from "vitest";
import { queueCandidates } from "@/data/queue-candidates";
import { evaluateCandidate, findTemplateClusters, hardRejectReason, heuristicSubstance, trigramSimilarity } from "./authenticity";

const cand = (id: string) => {
  const c = queueCandidates.find((x) => x.id === id)!;
  return evaluateCandidate({ id: c.id, category: c.category, mentions: c.mentions, storeCheck: c.storeCheck, counterScrape: c.counterScrape });
};

describe("authenticity gate", () => {
  it("hard-rejects affiliate shortlinks and buzzer phrases", () => {
    expect(hardRejectReason("cek keranjang kuning ya")).toMatch(/buzzer/);
    expect(hardRejectReason("beli di s.shopee.co.id/abc")).toMatch(/Shortlink/);
    expect(hardRejectReason("udah 2 tahun pake, minusnya berat")).toBeNull();
  });

  it("detects copy-paste templates across accounts", () => {
    expect(trigramSimilarity("collagen drink ini bagus banget wajib punya", "collagen drink ini bagus bgt wajib punya")).toBeGreaterThan(0.6);
    const clusters = findTemplateClusters(queueCandidates.find((c) => c.id === "cand-glowup-collagen-drink")!.mentions);
    expect(clusters.some((g) => g.length >= 3)).toBe(true);
  });

  it("rewards lived experience over hype", () => {
    expect(heuristicSubstance("udah 8 bulan pake buat lari di sudirman, minusnya pas angin kenceng")).toBeGreaterThanOrEqual(65);
    expect(heuristicSubstance("bagus banget wajib punya!!")).toBeLessThan(40);
  });

  it("quarantines the TikTok-only buzzer burst", () => {
    const ev = cand("cand-glowup-collagen-drink");
    expect(ev.verdict).toBe("karantina");
    expect(ev.buzzerCluster).toBe(true);
    expect(ev.gates.triangulation.pass).toBe(false);
  });

  it("graduates the strong organic candidate and still surfaces its zonk notes", () => {
    const ev = cand("cand-shokz-openrun-pro-2");
    expect(ev.verdict).toBe("siap");
    expect(ev.regret.length).toBeGreaterThan(0);
    expect(Object.values(ev.gates).every((g) => g.pass)).toBe(true);
  });

  it("holds candidates that fail time spread or the regret ratio", () => {
    expect(cand("cand-loop-quiet-2").gates.timeSpread.pass).toBe(false);
    expect(cand("cand-loop-quiet-2").verdict).toBe("tahan");
    expect(cand("cand-kahf-face-wash").gates.regret.pass).toBe(false);
  });

  it("fails gate (c) closed when the counter-scrape never ran or skipped a required term", () => {
    const c = queueCandidates.find((x) => x.id === "cand-shokz-openrun-pro-2")!;
    const base = { id: c.id, category: c.category, mentions: c.mentions, storeCheck: c.storeCheck };
    expect(evaluateCandidate(base).gates.regret.pass).toBe(false);
    expect(evaluateCandidate(base).verdict).toBe("tahan");
    const partial = evaluateCandidate({ ...base, counterScrape: { queries: ["nyesel", "rusak"], scrapedAt: c.scrapedAt } });
    expect(partial.gates.regret.pass).toBe(false);
    expect(partial.gates.regret.detail).toMatch(/overrated, zonk/);
  });

  it("never counts TikTok toward triangulation", () => {
    const c = queueCandidates.find((x) => x.id === "cand-shokz-openrun-pro-2")!;
    const tiktokOnly = c.mentions.map((m) => ({ ...m, platform: "tiktok" as const }));
    const ev = evaluateCandidate({ id: c.id, category: c.category, mentions: tiktokOnly, storeCheck: c.storeCheck, counterScrape: c.counterScrape });
    expect(ev.gates.triangulation.pass).toBe(false);
    expect(ev.gates.triangulation.detail).toMatch(/TikTok saja/);
  });
});
