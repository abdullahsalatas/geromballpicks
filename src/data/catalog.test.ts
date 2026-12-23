import { describe, expect, it } from "vitest";
import { isAllowedDestination } from "@/domains/affiliate/redirect";
import { CATEGORY_SLUGS, TALENT_SLUGS } from "@/domains/catalog/types";
import { categoryMix } from "@/domains/taste-gate/queue";
import { episodes, products, talents } from "./catalog";

describe("seed catalog invariants (ARCHITECTURE §9.1)", () => {
  it("has 30–48 items with unique slugs", () => {
    expect(products.length).toBeGreaterThanOrEqual(30);
    expect(products.length).toBeLessThanOrEqual(48);
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
  });

  it.each(CATEGORY_SLUGS)("%s holds 8–12 items at 60–70%% Talent", (slug) => {
    const m = categoryMix(slug, products);
    expect(m.total).toBeGreaterThanOrEqual(8);
    expect(m.total).toBeLessThanOrEqual(12);
    expect(m.withinBand).toBe(true);
  });

  it("covers all 9 talents", () => {
    expect(talents.map((t) => t.slug).sort()).toEqual([...TALENT_SLUGS].sort());
    for (const t of TALENT_SLUGS) expect(products.some((p) => p.lockers.includes(t))).toBe(true);
  });

  it("every route destination is allowlisted", () => {
    for (const p of products) for (const r of p.routes) expect(isAllowedDestination(r.url), `${p.slug} ${r.url}`).toBe(true);
  });

  it("every item has a caveat, a vouch and episode or receipts", () => {
    for (const p of products) {
      expect(p.skipIf.length, p.slug).toBeGreaterThan(10);
      expect(p.vouch.length, p.slug).toBeGreaterThan(10);
      expect(Boolean(p.episode) || p.quotes.length > 0, p.slug).toBe(true);
      expect(p.routes.length, p.slug).toBeGreaterThanOrEqual(2);
    }
  });

  it("references resolve (episodes, alternatives, origin talent in lockers)", () => {
    const slugs = new Set(products.map((p) => p.slug));
    for (const e of episodes) for (const i of e.items) expect(slugs.has(i.product), i.product).toBe(true);
    for (const p of products) {
      if (p.alternatives?.cheaper) expect(slugs.has(p.alternatives.cheaper)).toBe(true);
      if (p.alternatives?.upgrade) expect(slugs.has(p.alternatives.upgrade)).toBe(true);
      if (p.origin.kind === "talent") expect(p.lockers[0]).toBe(p.origin.talent);
      if (p.episode) expect(episodes.some((e) => e.slug === p.episode)).toBe(true);
    }
  });
});
