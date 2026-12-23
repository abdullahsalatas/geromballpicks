import "server-only";
import { cache } from "react";
import { categories, episodes, products as seedProducts, talents } from "@/data/catalog";
import { optimizeRoutes } from "@/domains/affiliate/optimizer";
import { rankProducts, type CommunitySignal } from "@/domains/ranking/composite";
import { log } from "@/lib/log";
import { store } from "@/lib/store";
import { applyCatalogOverrides } from "./overrides";
import type { Category, CategorySlug, Episode, Network, Product, RouteHealth, Talent, TalentSlug } from "./types";
import type { NavData, ProductRef, ProductView, SearchEntry, TalentRef } from "./view";

/* ---------- Static lookups ---------- */
const seedBySlug = new Map(seedProducts.map((p) => [p.slug, p]));
const talentBySlug = new Map(talents.map((t) => [t.slug, t]));
const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
const episodeSlugs: ReadonlySet<string> = new Set(episodes.map((e) => e.slug));

export const getCategories = (): Category[] => categories;
export const getCategory = (slug: string): Category | undefined => categoryBySlug.get(slug as CategorySlug);
export const getTalents = (): Talent[] => talents;
export const getTalent = (slug: string): Talent | undefined => talentBySlug.get(slug as TalentSlug);
export const getEpisodes = (): Episode[] => episodes;
export const getEpisode = (slug: string): Episode | undefined => episodes.find((e) => e.slug === slug);

/**
 * Seed-only lookup for fixed art direction (hero thumbnails). Never use it for listings, buy links
 * or detail pages: those must follow the live catalog so Unpublish/Displace take effect.
 */
export const getSeedProduct = (slug: string): Product | undefined => seedBySlug.get(slug);

export function talentRef(t: Talent): TalentRef {
  return { slug: t.slug, name: t.name, shortName: t.shortName, portrait: t.portrait };
}

/* ---------- Live signals (store) ---------- */
const liveSignals = cache(async (): Promise<{ community: Map<string, CommunitySignal>; counts: Map<string, number> }> => {
  try {
    const agg = await store().upvoteAggregates();
    const community = new Map<string, CommunitySignal>();
    const counts = new Map<string, number>();
    for (const [slug, a] of agg) {
      community.set(slug, { weightedUpvotes: a.weighted, engagedSessions: a.count });
      counts.set(slug, a.count);
    }
    return { community, counts };
  } catch (err) {
    log("warn", "catalog.live_signals_unavailable", { error: (err as Error).message });
    return { community: new Map(), counts: new Map() };
  }
});

/* ---------- Live catalog (seed + catalog_overrides) ---------- */
export interface LiveCatalog {
  products: Product[];
  bySlug: ReadonlyMap<string, Product>;
  /** "store" = ledger read and merged; "seed" = ledger unavailable, seed served as-is. */
  source: "store" | "seed";
}

/**
 * The storefront's single source of truth, memoised per request. Reads the publish ledger from the
 * active store (Supabase → Postgres → `.data/catalog-overrides.ndjson`) and merges it over the seed.
 * If the ledger cannot be read the seed is served so the storefront never goes blank.
 */
export const getLiveCatalog = cache(async (): Promise<LiveCatalog> => {
  let products: Product[] = seedProducts;
  let source: LiveCatalog["source"] = "seed";
  try {
    const [overrides, { community }] = await Promise.all([store().listCatalogOverrides(), liveSignals()]);
    const merged = applyCatalogOverrides(seedProducts, overrides, {
      episodeSlugs,
      rank: (items) => rankProducts(items, community).map((r) => r.item),
    });
    if (merged.report.skipped.length) log("warn", "catalog.overrides_skipped", { count: merged.report.skipped.length, first: merged.report.skipped[0] });
    if (merged.report.evicted.length) log("warn", "catalog.cap_evicted", { slugs: merged.report.evicted });
    products = merged.products;
    source = "store";
  } catch (err) {
    log("warn", "catalog.overrides_unavailable", { error: (err as Error).message });
  }
  return { products, bySlug: new Map(products.map((p) => [p.slug, p])), source };
});

export async function getLiveProductBySlug(slug: string): Promise<Product | undefined> {
  return (await getLiveCatalog()).bySlug.get(slug);
}

export async function getAllProducts(): Promise<Product[]> {
  return (await getLiveCatalog()).products;
}

export async function getLiveCategoryProducts(category: CategorySlug): Promise<Product[]> {
  return (await getAllProducts()).filter((p) => p.category === category);
}

export async function getLiveTalentProducts(talent: TalentSlug): Promise<Product[]> {
  return (await getAllProducts()).filter((p) => p.lockers.includes(talent));
}

export const getHealthOverrides = cache(async (): Promise<Map<string, Partial<Record<Network, RouteHealth>>>> => {
  const out = new Map<string, Partial<Record<Network, RouteHealth>>>();
  try {
    for (const r of await store().latestLinkHealth()) {
      out.set(r.productSlug, { ...(out.get(r.productSlug) ?? {}), [r.network]: r.health });
    }
  } catch (err) {
    log("warn", "catalog.link_health_unavailable", { error: (err as Error).message });
  }
  return out;
});

/* ---------- Ranking ---------- */
export interface RankedEntry {
  product: Product;
  rank: number;
}

/** Ranked catalog per category (composite score, backend only). */
export const getRankedCatalog = cache(async (): Promise<Record<CategorySlug, RankedEntry[]>> => {
  const [{ community }, products] = await Promise.all([liveSignals(), getAllProducts()]);
  const out = {} as Record<CategorySlug, RankedEntry[]>;
  for (const c of categories) {
    const ranked = rankProducts(
      products.filter((p) => p.category === c.slug),
      community,
    );
    out[c.slug] = ranked.map((r, i) => ({ product: r.item, rank: i + 1 }));
  }
  return out;
});

const rankOf = cache(async (): Promise<Map<string, number>> => {
  const ranked = await getRankedCatalog();
  return new Map(Object.values(ranked).flatMap((list) => list.map((e) => [e.product.slug, e.rank] as const)));
});

/* ---------- View builders ---------- */
function ref(bySlug: ReadonlyMap<string, Product>, slug: string | undefined): ProductRef | null {
  const p = slug ? bySlug.get(slug) : undefined;
  return p ? { slug: p.slug, name: p.name, priceIdr: p.priceIdr, image: p.image } : null;
}

async function toView(p: Product, rank: number): Promise<ProductView> {
  const [{ counts }, health, { bySlug }] = await Promise.all([liveSignals(), getHealthOverrides(), getLiveCatalog()]);
  const opt = optimizeRoutes(p.priceIdr, p.routes, health.get(p.slug));
  // One buy button per storefront label (Shopee XTRA and standard collapse into "Shopee").
  const seen = new Set<string>();
  const buyOptions = opt.quotes
    .filter((qt) => qt.route.health === "healthy" || qt === opt.primary)
    .filter((qt) => (health.get(p.slug)?.[qt.route.network] ?? qt.route.health) === "healthy")
    .filter((qt) => (seen.has(qt.route.label) ? false : (seen.add(qt.route.label), true)))
    .map((qt) => ({ network: qt.route.network, label: qt.route.label, primary: qt === opt.primary }));

  const ep = p.episode ? episodes.find((e) => e.slug === p.episode) : undefined;
  const origin = p.origin.kind === "talent" ? talentBySlug.get(p.origin.talent) : undefined;
  return {
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category: p.category,
    categoryName: categoryBySlug.get(p.category)?.name ?? p.category,
    priceIdr: p.priceIdr,
    image: p.image,
    rank,
    originTalent: origin ? talentRef(origin) : null,
    vouch: p.vouch,
    talentNote: p.talentNote,
    upvotes: p.community.upvotes + (counts.get(p.slug) ?? 0),
    skipIf: p.skipIf,
    quotes: p.quotes,
    episode: ep ? { slug: ep.slug, title: ep.title, timestampSec: ep.items.find((i) => i.product === p.slug)?.timestampSec } : null,
    buyOptions,
    cheaper: ref(bySlug, p.alternatives?.cheaper),
    upgrade: ref(bySlug, p.alternatives?.upgrade),
    lockers: p.lockers.flatMap((s) => {
      const t = talentBySlug.get(s);
      return t ? [talentRef(t)] : [];
    }),
    isPitchBoy: Boolean(p.isPitchBoy),
  };
}

export async function getProductView(slug: string): Promise<ProductView | null> {
  const p = await getLiveProductBySlug(slug);
  if (!p) return null;
  return toView(p, (await rankOf()).get(slug) ?? 0);
}

export interface CategorySection {
  category: Category;
  items: ProductView[];
}

/** All categories with every ranked item (storefront shows the top 3 that fit the budget). */
export const getStorefront = cache(async (): Promise<CategorySection[]> => {
  const ranked = await getRankedCatalog();
  return Promise.all(
    categories.map(async (category) => ({
      category,
      items: await Promise.all(ranked[category.slug].map((e) => toView(e.product, e.rank))),
    })),
  );
});

/** Locker items ordered by composite rank across categories. */
export async function getLocker(talent: TalentSlug): Promise<ProductView[]> {
  const [sections, { community }, items] = await Promise.all([getStorefront(), liveSignals(), getLiveTalentProducts(talent)]);
  const scoreOrder = new Map(rankProducts(items, community).map((r, i) => [r.item.slug, i]));
  return sections
    .flatMap((s) => s.items)
    .filter((v) => v.lockers.some((l) => l.slug === talent))
    .sort((a, b) => (scoreOrder.get(a.slug) ?? 0) - (scoreOrder.get(b.slug) ?? 0));
}

export interface LockerSummary {
  count: number;
  /** Up to `n` product photos for the folder preview (items without a photo are skipped). */
  photos: string[];
  categories: Category[];
}

export async function getLockerSummary(talent: TalentSlug, n = 3): Promise<LockerSummary> {
  const items = await getLiveTalentProducts(talent);
  const slugs = new Set(items.map((p) => p.category));
  return {
    count: items.length,
    photos: items.flatMap((p) => (p.image ? [p.image] : [])).slice(0, n),
    categories: categories.filter((c) => slugs.has(c.slug)),
  };
}

export async function getSearchIndex(): Promise<SearchEntry[]> {
  return (await getAllProducts()).map((p) => ({
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category: p.category,
    categoryName: categoryBySlug.get(p.category)?.name ?? p.category,
    priceIdr: p.priceIdr,
    image: p.image,
    origin: p.origin.kind === "talent" ? `${talentBySlug.get(p.origin.talent)?.shortName ?? ""}'s Pick` : "Vouched by Indo",
    tags: [...p.tags, ...p.lockers.map((s) => talentBySlug.get(s)?.name ?? "")].filter(Boolean),
  }));
}

/** Pitch Boy native capsule is the nav spotlight; falls back to the first Pitch Boy item. */
const NAV_SPOTLIGHT = "pitch-boy-matchday-capsule-tee";

export async function getNavData(): Promise<NavData> {
  const { products, bySlug } = await getLiveCatalog();
  const spot = [bySlug.get(NAV_SPOTLIGHT), ...products.filter((p) => p.isPitchBoy), ...products].find((p) => p?.image);
  return {
    categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    talents: talents.map((t) => ({ ...talentRef(t), role: t.role })),
    spotlight: spot
      ? {
          slug: spot.slug,
          name: spot.name,
          priceIdr: spot.priceIdr,
          image: spot.image,
          vouch: spot.vouch,
          categoryName: categoryBySlug.get(spot.category)?.name ?? spot.category,
        }
      : null,
  };
}
