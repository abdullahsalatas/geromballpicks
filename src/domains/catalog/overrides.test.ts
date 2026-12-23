import { describe, expect, it } from "vitest";
import { products as seed } from "@/data/catalog";
import { categoryMix, CATEGORY_MAX } from "@/domains/taste-gate/queue";
import { applyCatalogOverrides, candidateToProduct, overridesForDecision, parseCatalogOverrides, type CatalogOverride } from "./overrides";
import { makeCandidate, makeDecision } from "./test-fixtures";
import type { Product } from "./types";

const wellness = (list: readonly Product[]) => list.filter((p) => p.category === "wellness");
const lowestNetizen = (cat: string) => [...seed].reverse().find((p) => p.category === cat && p.origin.kind === "netizen")!;

describe("candidateToProduct", () => {
  it("maps a validated candidate (with editor edits) to a storefront Product", () => {
    const r = candidateToProduct({ ...makeCandidate(), edits: { name: "Botol Uji Edit", priceIdr: 175_000 } }, "2026-12-20T10:00:00.000Z");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.product).toMatchObject({
      slug: "kandidat-uji",
      name: "Botol Uji Edit",
      priceIdr: 175_000,
      origin: { kind: "talent", talent: "ole-alatas" },
      lockers: ["ole-alatas"],
      community: { upvotes: 0, engagedSessions: 0 },
      addedAt: "2026-12-20",
    });
    expect(r.product.quotes).toHaveLength(1);
  });

  it("rejects payloads that fail the staging schema (e.g. a non-allowlisted image host)", () => {
    expect(candidateToProduct({ ...makeCandidate(), image: "https://evil.example/x.jpg" }, "2026-12-20T10:00:00.000Z").ok).toBe(false);
  });
});

describe("overridesForDecision (mirrors record_queue_decision)", () => {
  it("approve → one publish row; displace → publish + unpublish; reject/edit → none", () => {
    const c = makeCandidate();
    expect(overridesForDecision(makeDecision({ id: "d1", candidateId: c.id, action: "approve" }), c, 0).map((r) => r.action)).toEqual(["publish"]);
    const disp = overridesForDecision(makeDecision({ id: "d2", candidateId: c.id, action: "displace", displaceSlug: "x-y" }), c, 5);
    expect(disp.map((r) => [r.action, r.productSlug, r.seq])).toEqual([
      ["publish", c.id, 5],
      ["unpublish", "x-y", 6],
    ]);
    expect(overridesForDecision(makeDecision({ id: "d3", candidateId: c.id, action: "reject" }), c, 0)).toEqual([]);
  });

  it("uses the edited category, like the SQL function", () => {
    const c = makeCandidate();
    const [row] = overridesForDecision(makeDecision({ id: "d1", candidateId: c.id, action: "approve", edits: { category: "sleeping" } }), c, 0);
    expect(row?.category).toBe("sleeping");
  });

  it("every produced row passes the ledger schema", () => {
    const c = makeCandidate();
    const rows = overridesForDecision(makeDecision({ id: "d1", candidateId: c.id, action: "displace", displaceSlug: "a-b" }), c, 0);
    expect(parseCatalogOverrides(JSON.parse(JSON.stringify(rows)) as unknown[]).dropped).toEqual([]);
  });
});

describe("applyCatalogOverrides", () => {
  it("Approve adds the item and keeps the category inside 8–12 and the 60–70% talent band", () => {
    const c = makeCandidate();
    const { products, report } = applyCatalogOverrides(seed, overridesForDecision(makeDecision({ id: "d1", candidateId: c.id, action: "approve" }), c, 0));
    expect(products.some((p) => p.slug === c.id)).toBe(true);
    expect(report.published).toEqual([c.id]);
    const mix = categoryMix("wellness", products);
    expect(mix.total).toBe(10);
    expect(mix.withinBand).toBe(true);
  });

  it("Displace swaps the displaced item out in the same decision (count unchanged)", () => {
    const victim = lowestNetizen("wellness");
    const c = makeCandidate({ id: "netizen-baru", origin: "netizen", talent: undefined });
    const rows = overridesForDecision(makeDecision({ id: "d1", candidateId: c.id, action: "displace", displaceSlug: victim.slug }), c, 0);
    const { products } = applyCatalogOverrides(seed, rows);
    expect(products.some((p) => p.slug === c.id)).toBe(true);
    expect(products.some((p) => p.slug === victim.slug)).toBe(false);
    expect(wellness(products)).toHaveLength(wellness(seed).length);
  });

  it("a Displace whose publish row is invalid applies nothing (atomic)", () => {
    const victim = lowestNetizen("wellness");
    const c = makeCandidate({ id: "rusak" });
    const rows = overridesForDecision(makeDecision({ id: "d1", candidateId: c.id, action: "displace", displaceSlug: victim.slug }), c, 0);
    rows[0] = { ...rows[0]!, payload: { ...rows[0]!.payload, priceIdr: -1 } };
    const { products, report } = applyCatalogOverrides(seed, rows);
    expect(products.some((p) => p.slug === victim.slug)).toBe(true);
    expect(products.some((p) => p.slug === c.id)).toBe(false);
    expect(report.skipped).toHaveLength(1);
  });

  it("Unpublish hides an item; a later publish brings it back (chronological order wins)", () => {
    const c = makeCandidate();
    const publish = overridesForDecision(makeDecision({ id: "d1", candidateId: c.id, action: "approve", at: "2026-12-20T10:00:00.000Z" }), c, 0);
    const unpublish: CatalogOverride = { ...publish[0]!, decisionId: "d2", seq: 1, action: "unpublish", payload: {}, at: "2026-12-21T10:00:00.000Z" };
    const republish: CatalogOverride = { ...publish[0]!, decisionId: "d3", seq: 2, at: "2026-12-22T10:00:00.000Z" };

    expect(applyCatalogOverrides(seed, [...publish, unpublish]).products.some((p) => p.slug === c.id)).toBe(false);
    // Input order does not matter, timestamps do.
    expect(applyCatalogOverrides(seed, [republish, unpublish, ...publish]).products.some((p) => p.slug === c.id)).toBe(true);
  });

  it("Unpublish can hide a seed item", () => {
    const target = seed[0]!;
    const row: CatalogOverride = {
      seq: 0, decisionId: "d1", candidateId: target.slug, productSlug: target.slug, category: target.category,
      origin: target.origin.kind, action: "unpublish", payload: {}, editor: "e", at: "2026-12-20T10:00:00.000Z",
    };
    expect(applyCatalogOverrides(seed, [row]).products.some((p) => p.slug === target.slug)).toBe(false);
  });

  it("hard cap: a 13th item evicts the lowest-ranked item of the newcomer's origin bucket", () => {
    const rows: CatalogOverride[] = [];
    for (let i = 0; i < 4; i++) {
      const c = makeCandidate({ id: `isi-${i}`, origin: i % 2 ? "netizen" : "talent", talent: i % 2 ? undefined : "basya" });
      rows.push(...overridesForDecision(makeDecision({ id: `d${i}`, candidateId: c.id, action: "approve", at: `2026-12-2${i}T10:00:00.000Z` }), c, i));
    }
    const { products, report } = applyCatalogOverrides(seed, rows);
    expect(wellness(products)).toHaveLength(CATEGORY_MAX);
    expect(report.evicted).toHaveLength(1);
    expect(products.find((p) => p.slug === report.evicted[0])).toBeUndefined();
    // Lowest composite rank in the newcomer's (netizen) bucket: the earlier zero-upvote netizen approval.
    expect(report.evicted[0]).toBe("isi-1");
    expect(products.some((p) => p.slug === "isi-3")).toBe(true);
  });

  it("publishing onto an existing slug updates it in place and keeps earned upvotes", () => {
    const existing = seed[0]!;
    const c = makeCandidate({ id: existing.slug, category: existing.category, priceIdr: 99_000, image: "" });
    const { products } = applyCatalogOverrides(seed, overridesForDecision(makeDecision({ id: "d1", candidateId: c.id, action: "approve" }), c, 0));
    const p = products.find((x) => x.slug === existing.slug)!;
    expect(p.priceIdr).toBe(99_000);
    expect(p.community).toEqual(existing.community);
    expect(p.image).toBe(existing.image);
    expect(products).toHaveLength(seed.length);
  });
});
