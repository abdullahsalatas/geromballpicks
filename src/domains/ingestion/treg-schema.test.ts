import { describe, expect, it } from "vitest";
import { TregRawCandidateSchema, TregRawFileSchema, TregRawMentionSchema } from "./treg-schema";

const account = { ageDays: 900, followers: 300, following: 250, topicDiversity: 0.7 };
const mention = { platform: "x", handle: "@a", text: "udah 3 bulan dipake", url: "https://x.com/a/status/1", postedAt: "2026-10-01T07:00:00+07:00", account };
const candidate = {
  rawId: "treg-1",
  name: "Contoh Produk",
  category: "sleeping",
  priceIdr: 250_000,
  storeCheck: { officialStore: "Toko Resmi" },
  mentions: [mention],
  scrapedAt: "2026-12-22T03:00:00+07:00",
};

describe("Treg raw schema", () => {
  it("applies safe defaults", () => {
    const c = TregRawCandidateSchema.parse(candidate);
    expect(c.brand).toBe("");
    expect(c.routes).toEqual([]);
    expect(c.mentions[0]!.kind).toBe("praise");
    expect(c.mentions[0]!.account.bio).toBe("");
    expect(c.storeCheck.priceToValue).toBe("");
    expect(c.counterScrape).toBeUndefined();
  });

  it("rejects unknown categories, non-https sources and naive timestamps", () => {
    expect(TregRawCandidateSchema.safeParse({ ...candidate, category: "kitchen" }).success).toBe(false);
    expect(TregRawMentionSchema.safeParse({ ...mention, url: "http://x.com/a" }).success).toBe(false);
    expect(TregRawMentionSchema.safeParse({ ...mention, url: "https://user:pw@x.com/a" }).success).toBe(false);
    expect(TregRawMentionSchema.safeParse({ ...mention, postedAt: "2026-10-01 07:00" }).success).toBe(false);
    expect(TregRawMentionSchema.safeParse({ ...mention, platform: "facebook" }).success).toBe(false);
  });

  it("requires at least one mention and a positive integer price", () => {
    expect(TregRawCandidateSchema.safeParse({ ...candidate, mentions: [] }).success).toBe(false);
    expect(TregRawCandidateSchema.safeParse({ ...candidate, priceIdr: 12.5 }).success).toBe(false);
    expect(TregRawCandidateSchema.safeParse({ ...candidate, priceIdr: 0 }).success).toBe(false);
  });

  it("locks the file envelope version and caps the candidate count", () => {
    const ok = { version: 1, generatedAt: "2026-12-22T03:20:00+07:00", candidates: [] };
    expect(TregRawFileSchema.parse(ok).source).toBe("treg_weekly");
    expect(TregRawFileSchema.safeParse({ ...ok, version: 2 }).success).toBe(false);
    expect(TregRawFileSchema.safeParse({ ...ok, candidates: Array.from({ length: 501 }, () => ({})) }).success).toBe(false);
  });

  it("forces counter-scrape queries to be non-empty", () => {
    const bad = { ...candidate, counterScrape: { queries: [], scrapedAt: "2026-12-22T03:00:00+07:00" } };
    expect(TregRawCandidateSchema.safeParse(bad).success).toBe(false);
  });
});
