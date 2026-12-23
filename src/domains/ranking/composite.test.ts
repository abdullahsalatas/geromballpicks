import { describe, expect, it } from "vitest";
import { baseTrust, rankProducts, wilsonLowerBound } from "./composite";

const item = (slug: string, talentVouch: number, organicAccounts: number, upvotes: number, engagedSessions: number) => ({
  slug,
  trust: { talentVouch, organicAccounts },
  community: { upvotes, engagedSessions },
});

describe("composite ranking", () => {
  it("Wilson lower bound rewards volume at equal ratio", () => {
    expect(wilsonLowerBound(50, 100)).toBeGreaterThan(wilsonLowerBound(5, 10));
    expect(wilsonLowerBound(0, 0)).toBeGreaterThanOrEqual(0);
  });

  it("base trust saturates and stays within 0..1", () => {
    expect(baseTrust(1, 1000)).toBeLessThanOrEqual(1);
    expect(baseTrust(0, 0)).toBe(0);
    expect(baseTrust(0.9, 10)).toBeGreaterThan(baseTrust(0, 10));
  });

  it("an unverified SKU cannot brute-force past a talent-vouched, multi-receipt #1 with upvotes alone", () => {
    const vouched = item("vouched", 0.95, 18, 248, 820);
    const stuffed = item("stuffed", 0, 0, 5000, 5000); // 100% upvote ratio, zero trust
    const ranked = rankProducts([vouched, stuffed]);
    expect(ranked[0]!.item.slug).toBe("vouched");
  });

  it("live weighted upvotes move items within a category", () => {
    const a = item("a", 0.8, 10, 100, 500);
    const b = item("b", 0.8, 10, 98, 500);
    expect(rankProducts([a, b])[0]!.item.slug).toBe("a");
    const live = new Map([["b", { weightedUpvotes: 80, engagedSessions: 80 }]]);
    expect(rankProducts([a, b], live)[0]!.item.slug).toBe("b");
  });

  it("quarantined (weight 0) upvotes add sessions but no score", () => {
    const a = item("a", 0.8, 10, 100, 500);
    const b = item("b", 0.8, 10, 98, 500);
    const live = new Map([["b", { weightedUpvotes: 0, engagedSessions: 300 }]]);
    expect(rankProducts([a, b], live)[0]!.item.slug).toBe("a");
  });
});
