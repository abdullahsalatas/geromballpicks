import { describe, expect, it } from "vitest";
import type { AffiliateRoute } from "@/domains/catalog/types";
import { optimizeRoutes, quoteRoute } from "./optimizer";

const r = (network: AffiliateRoute["network"], rate: number, extra: Partial<AffiliateRoute> = {}): AffiliateRoute => ({
  network,
  label: network,
  url: "https://shopee.co.id/x",
  rate,
  health: "healthy",
  ...extra,
});

describe("affiliate optimizer", () => {
  it("applies the Shopee non-XTRA Rp10K cap", () => {
    expect(quoteRoute(650_000, r("shopee_standard", 0.05, { capIdr: 10_000 })).payoutIdr).toBe(10_000);
  });

  it("applies the Tokopedia Rp20K cap", () => {
    expect(quoteRoute(4_899_000, r("tokopedia", 0.05, { capIdr: 20_000 })).payoutIdr).toBe(20_000);
  });

  it("XTRA = uncapped seller layer + capped base", () => {
    const q = quoteRoute(650_000, r("shopee_xtra", 0.03, { xtraRate: 0.08, capIdr: 10_000 }));
    expect(q.payoutIdr).toBe(52_000 + 10_000);
  });

  it("Pitch Boy owned margin is 45%", () => {
    expect(quoteRoute(389_000, r("pitch_boy", 0.45)).payoutIdr).toBe(175_050);
  });

  it("picks the highest payout as primary, next as fallback, and flags cap traps on >Rp200K", () => {
    const res = optimizeRoutes(650_000, [r("shopee_standard", 0.05, { capIdr: 10_000 }), r("tiktok_shop", 0.12), r("shopee_xtra", 0.03, { xtraRate: 0.08, capIdr: 10_000 })]);
    expect(res.primary?.route.network).toBe("tiktok_shop");
    expect(res.fallback?.route.network).toBe("shopee_xtra");
    expect(res.capTraps.map((t) => t.network)).toContain("shopee_standard");
  });

  it("fails over past unhealthy routes", () => {
    const res = optimizeRoutes(650_000, [r("tiktok_shop", 0.12), r("shopee_xtra", 0.03, { xtraRate: 0.06, capIdr: 10_000 })], { tiktok_shop: "dead" });
    expect(res.primary?.route.network).toBe("shopee_xtra");
  });

  it("no cap trap on cheap items", () => {
    const res = optimizeRoutes(68_000, [r("shopee_standard", 0.05, { capIdr: 10_000 }), r("tiktok_shop", 0.12)]);
    expect(res.capTraps).toHaveLength(0);
  });
});
