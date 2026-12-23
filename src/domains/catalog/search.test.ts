import { describe, expect, it } from "vitest";
import { categories, products, talents } from "@/data/catalog";
import { searchCatalog } from "./search";
import type { SearchEntry } from "./view";

const index: SearchEntry[] = products.map((p) => ({
  slug: p.slug,
  name: p.name,
  brand: p.brand,
  category: p.category,
  categoryName: categories.find((c) => c.slug === p.category)!.name,
  priceIdr: p.priceIdr,
  image: p.image,
  origin: "x",
  tags: [...p.tags, ...p.lockers.map((s) => talents.find((t) => t.slug === s)!.name)],
}));

describe("fuzzy Indonesian search", () => {
  it("expands everyday words", () => {
    expect(searchCatalog(index, "botol")[0]?.entry.slug).toBe("hydro-flask-wide-mouth-32oz");
    expect(searchCatalog(index, "bantal").map((h) => h.entry.slug)).toContain("doze-ergonomic-memory-foam-pillow");
  });
  it("tolerates typos", () => {
    expect(searchCatalog(index, "hidro flsk").map((h) => h.entry.slug)).toContain("hydro-flask-wide-mouth-32oz");
    expect(searchCatalog(index, "keychorn").map((h) => h.entry.slug)).toContain("keychron-k2-pro");
  });
  it("finds by talent name", () => {
    expect(searchCatalog(index, "ole alatas", 20).map((h) => h.entry.slug)).toContain("seiko-5-sports-srpd55");
  });
  it("returns nothing for unknown products", () => {
    expect(searchCatalog(index, "kulkas dua pintu")).toHaveLength(0);
  });
});
