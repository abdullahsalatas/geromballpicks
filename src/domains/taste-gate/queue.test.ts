import { describe, expect, it } from "vitest";
import type { Product } from "@/domains/catalog/types";
import { categoryMix, evaluateDecision, projectMix, suggestDisplacement } from "./queue";

const p = (slug: string, kind: "talent" | "netizen"): Pick<Product, "slug" | "category" | "origin"> => ({
  slug,
  category: "wellness",
  origin: kind === "talent" ? { kind: "talent", talent: "ole-alatas" } : { kind: "netizen" },
});
const items = [...Array.from({ length: 6 }, (_, i) => p(`t${i}`, "talent")), ...Array.from({ length: 3 }, (_, i) => p(`n${i}`, "netizen"))];

describe("taste gate mix & cap", () => {
  it("computes the 6/3 mix as within band", () => {
    const m = categoryMix("wellness", items);
    expect(m.total).toBe(9);
    expect(m.withinBand).toBe(true);
  });

  it("allows one more netizen pick (6/4 = 60%) but blocks a second without a note", () => {
    const m = categoryMix("wellness", items);
    expect(evaluateDecision({ action: "approve", origin: "netizen", mix: m, verdict: "siap", regretRatioExceeded: false }).allowed).toBe(true);
    const m2 = projectMix(m, "netizen");
    const blocked = evaluateDecision({ action: "approve", origin: "netizen", mix: m2, verdict: "siap", regretRatioExceeded: false });
    expect(blocked.allowed).toBe(false);
    expect(evaluateDecision({ action: "approve", origin: "netizen", mix: m2, verdict: "siap", regretRatioExceeded: false, note: "override: kategori butuh opsi hemat" }).allowed).toBe(true);
  });

  it("requires displace at the 12-item cap", () => {
    const full = categoryMix("wellness", [...items, p("t6", "talent"), p("t7", "talent"), p("n3", "netizen")]);
    expect(full.atCap).toBe(true);
    expect(evaluateDecision({ action: "approve", origin: "netizen", mix: full, verdict: "siap", regretRatioExceeded: false }).allowed).toBe(false);
    expect(evaluateDecision({ action: "displace", origin: "netizen", mix: full, displaced: p("n3", "netizen"), verdict: "siap", regretRatioExceeded: false }).allowed).toBe(true);
  });

  it("never publishes quarantined candidates", () => {
    const m = categoryMix("wellness", items);
    expect(evaluateDecision({ action: "approve", origin: "netizen", mix: m, verdict: "karantina", regretRatioExceeded: false, note: "please let me" }).allowed).toBe(false);
  });

  it("suggests the lowest-ranked same-origin item for displacement", () => {
    expect(suggestDisplacement(items, "netizen")?.slug).toBe("n2");
  });
});
