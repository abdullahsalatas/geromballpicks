import { describe, expect, it } from "vitest";
import { buildTestimonies } from "./testimonies";
import type { ProductView } from "./view";

const base: ProductView = {
  slug: "x",
  name: "X",
  brand: "B",
  category: "wellness",
  categoryName: "Wellness",
  priceIdr: 100_000,
  image: "/x.jpg",
  rank: 1,
  originTalent: null,
  vouch: "Vouch editorial.",
  upvotes: 0,
  skipIf: "Skip.",
  quotes: [],
  episode: null,
  buyOptions: [],
  cheaper: null,
  upgrade: null,
  lockers: [],
  isPitchBoy: false,
};

const ole = { slug: "ole-alatas", name: "Ole Alatas", shortName: "Ole", portrait: "/ole.jpg" };

describe("buildTestimonies", () => {
  it("puts the talent note first with episode provenance, then netizen quotes", () => {
    const t = buildTestimonies({
      ...base,
      originTalent: ole,
      talentNote: "Gue pake tiap hari.",
      episode: { slug: "pojok-debat-412", title: "Pojok Debat #412", timestampSec: 754 },
      quotes: [{ platform: "x", handle: "@a", text: "awet", date: "2026-08-14", url: "https://x.com/search?q=awet" }],
    });
    expect(t).toHaveLength(2);
    expect(t[0]).toMatchObject({ author: "Ole Alatas", context: "Dipakai di Pojok Debat #412, menit 12:34", link: { href: "/ep/pojok-debat-412", external: false } });
    expect(t[1]).toMatchObject({ author: "@a", context: "di X, 14 Agu 2026", link: { external: true } });
  });

  it("links the talent's locker when there is no episode", () => {
    const [first] = buildTestimonies({ ...base, originTalent: ole, talentNote: "Mantap." });
    expect(first?.link?.href).toBe("/talent/ole-alatas");
  });

  it("ignores a talent note without an origin talent and falls back to the editorial vouch", () => {
    const t = buildTestimonies({ ...base, talentNote: "orphan" });
    expect(t).toEqual([{ id: "editorial", quote: "Vouch editorial.", author: "Tim GEROMBALL Picks", context: "Kenapa masuk daftar" }]);
  });
});
