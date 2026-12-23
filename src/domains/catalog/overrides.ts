/**
 * Live catalog = seed catalog (src/data/catalog.ts) + the append-only publish ledger
 * `catalog_overrides` (supabase/migrations/0002, written by `record_queue_decision`; the file store
 * mirrors it in `.data/catalog-overrides.ndjson`).
 *
 * Pure module (no `server-only`, no env, no fs): the repository, all three stores and the unit tests
 * share one merge implementation.
 *
 * Merge rules (ARCHITECTURE §9.1, CLAUDE.md §1.8):
 * - Ledger rows are grouped by decision and applied in chronological order (created_at, then insert
 *   order). A decision applies atomically: if any of its rows is invalid the whole decision is
 *   skipped, so a Displace never removes the old item without adding the new one (or vice versa).
 * - `publish` adds the approved candidate (or updates the product with that slug).
 * - `unpublish` hides the product (seed or previously published) until a later `publish`.
 * - Hard cap: after each decision, a category above CATEGORY_MAX evicts its lowest-ranked item in
 *   the newcomer's origin bucket (the locked default displacement). The 60–70 / 30–40 mix band is
 *   enforced before the write by `evaluateDecision` in src/domains/taste-gate/queue.ts.
 */
import { z } from "zod";
import { rankProducts } from "@/domains/ranking/composite";
import { CATEGORY_MAX, suggestDisplacement } from "@/domains/taste-gate/queue";
import { StagingCandidateSchema, type StagingCandidate } from "@/domains/taste-gate/staging";
import type { QueueDecision } from "@/lib/store/types";
import { CATEGORY_SLUGS, type CategorySlug, type Product, type SourceQuote } from "./types";

/* ---------- Ledger row ---------- */
export const OVERRIDE_ACTIONS = ["publish", "unpublish"] as const;
export type OverrideAction = (typeof OVERRIDE_ACTIONS)[number];

const SLUG = /^[a-z0-9-]+$/;

export const CatalogOverrideSchema = z.object({
  /** Insert order (identity id in Postgres, line index in the file store). Tie-breaker for `at`. */
  seq: z.number().int().min(0),
  decisionId: z.string().min(1).max(64),
  candidateId: z.string().regex(SLUG).max(96),
  productSlug: z.string().regex(SLUG).max(96),
  category: z.enum(CATEGORY_SLUGS),
  origin: z.enum(["talent", "netizen"]),
  action: z.enum(OVERRIDE_ACTIONS),
  payload: z.record(z.string(), z.unknown()),
  editor: z.string().max(320),
  at: z.iso.datetime({ offset: true }),
});
export type CatalogOverride = z.output<typeof CatalogOverrideSchema>;

/** Validates raw rows from any backend; one malformed row never hides the rest. */
export function parseCatalogOverrides(raw: readonly unknown[]): { rows: CatalogOverride[]; dropped: { index: number; issues: string[] }[] } {
  const rows: CatalogOverride[] = [];
  const dropped: { index: number; issues: string[] }[] = [];
  raw.forEach((entry, index) => {
    const parsed = CatalogOverrideSchema.safeParse(entry);
    if (parsed.success) rows.push(parsed.data);
    else dropped.push({ index, issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) });
  });
  return { rows, dropped };
}

const EditsSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    priceIdr: z.number().int().positive().max(100_000_000).optional(),
    category: z.enum(CATEGORY_SLUGS).optional(),
    vouch: z.string().trim().min(1).max(200).optional(),
  })
  .catch({});
type Edits = z.output<typeof EditsSchema>;

/**
 * Ledger rows a decision produces. Mirrors `public.record_queue_decision` in
 * supabase/migrations/0002 exactly (the file store uses this; DB stores run the SQL function).
 */
export function overridesForDecision(
  d: QueueDecision,
  candidate: StagingCandidate,
  firstSeq: number,
): CatalogOverride[] {
  if (d.action !== "approve" && d.action !== "displace") return [];
  const edits = d.edits ?? {};
  const category = (edits.category as CategorySlug | undefined) ?? candidate.category;
  const base = { decisionId: d.id, candidateId: candidate.id, category, origin: candidate.origin, editor: d.editor, at: d.at };
  const rows: CatalogOverride[] = [
    { ...base, seq: firstSeq, productSlug: candidate.id, action: "publish", payload: { ...candidate, edits } },
  ];
  if (d.action === "displace" && d.displaceSlug) {
    rows.push({ ...base, seq: firstSeq + 1, productSlug: d.displaceSlug, action: "unpublish", payload: { replacedBy: candidate.id } });
  }
  return rows;
}

/* ---------- Candidate → Product ---------- */
const MAX_QUOTES = 6;

export interface ProductContext {
  /** Known episode slugs: a candidate's free-text episode only links when it names one. */
  episodeSlugs?: ReadonlySet<string>;
}

/** Turns a validated publish payload into a storefront Product. `null` = payload invalid. */
export function candidateToProduct(
  payload: Record<string, unknown>,
  publishedAt: string,
  ctx: ProductContext = {},
): { ok: true; product: Product } | { ok: false; issues: string[] } {
  const parsed = StagingCandidateSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) };
  const c = parsed.data;
  const edits: Edits = EditsSchema.parse(payload.edits ?? {});

  const praise = c.mentions.filter((m) => m.kind === "praise");
  const quotes: SourceQuote[] = praise.slice(0, MAX_QUOTES).map((m) => ({
    platform: m.platform,
    handle: m.handle,
    text: m.text,
    url: m.url,
    date: m.postedAt.slice(0, 10),
  }));
  const organicAccounts = new Set(praise.map((m) => `${m.platform}:${m.handle.toLowerCase()}`)).size;
  const vouch = edits.vouch ?? c.suggestedVouch;

  const product: Product = {
    slug: c.id,
    name: edits.name ?? c.name,
    brand: c.brand,
    category: edits.category ?? c.category,
    priceIdr: edits.priceIdr ?? c.priceIdr,
    image: c.image,
    origin: c.origin === "talent" && c.talent ? { kind: "talent", talent: c.talent } : { kind: "netizen" },
    lockers: c.origin === "talent" && c.talent ? [c.talent] : [],
    vouch,
    talentNote: c.origin === "talent" ? vouch : undefined,
    skipIf: c.skipIf ?? "",
    quotes,
    episode: c.episode && ctx.episodeSlugs?.has(c.episode) ? c.episode : undefined,
    routes: c.routes.map((r) => ({ ...r })),
    trust: { talentVouch: c.origin === "talent" ? 0.8 : 0, organicAccounts },
    community: { upvotes: 0, engagedSessions: 0 },
    tags: [c.brand, ...(edits.name && edits.name !== c.name ? [c.name] : [])].map((t) => t.trim()).filter(Boolean),
    isPitchBoy: c.routes.some((r) => r.network === "pitch_boy") || undefined,
    addedAt: publishedAt.slice(0, 10),
  };
  return { ok: true, product };
}

/** Publishing onto an existing slug updates the editorial fields but keeps earned signals. */
function mergeOnto(existing: Product, next: Product): Product {
  return {
    ...existing,
    ...next,
    image: next.image || existing.image,
    skipIf: next.skipIf || existing.skipIf,
    quotes: next.quotes.length ? next.quotes : existing.quotes,
    lockers: [...new Set([...next.lockers, ...existing.lockers])],
    episode: next.episode ?? existing.episode,
    community: existing.community,
    trust: {
      talentVouch: Math.max(existing.trust.talentVouch, next.trust.talentVouch),
      organicAccounts: Math.max(existing.trust.organicAccounts, next.trust.organicAccounts),
    },
    alternatives: existing.alternatives,
    tags: [...new Set([...existing.tags, ...next.tags])],
    addedAt: existing.addedAt,
  };
}

/* ---------- Merge ---------- */
export interface MergeReport {
  /** Slugs added or updated by a publish row. */
  published: string[];
  /** Slugs hidden by an unpublish row. */
  hidden: string[];
  /** Slugs removed by the hard-cap safety net (e.g. two concurrent Approves on a full category). */
  evicted: string[];
  skipped: { decisionId: string; reason: string }[];
}

export interface MergeOptions extends ProductContext {
  /** Best-first ranking used by the hard-cap safety net. Default: composite score, seed signals only. */
  rank?: (items: Product[]) => Product[];
}

const defaultRank = (items: Product[]): Product[] => rankProducts(items).map((r) => r.item);

export function applyCatalogOverrides(
  seed: readonly Product[],
  overrides: readonly CatalogOverride[],
  opts: MergeOptions = {},
): { products: Product[]; report: MergeReport } {
  const rank = opts.rank ?? defaultRank;
  const report: MergeReport = { published: [], hidden: [], evicted: [], skipped: [] };
  // Insertion-ordered: seed order first, newly published items appended.
  const live = new Map<string, Product>(seed.map((p) => [p.slug, p]));

  const sorted = [...overrides].sort((a, b) => a.at.localeCompare(b.at) || a.seq - b.seq);
  const groups = new Map<string, CatalogOverride[]>();
  for (const row of sorted) {
    const g = groups.get(row.decisionId);
    if (g) g.push(row);
    else groups.set(row.decisionId, [row]);
  }

  for (const [decisionId, rows] of groups) {
    // Build the decision's effect first; commit only if every row is valid.
    const publishes: Product[] = [];
    let invalid: string | null = null;
    for (const row of rows) {
      if (row.action !== "publish") continue;
      const r = candidateToProduct(row.payload, row.at, opts);
      if (!r.ok) {
        invalid = `${row.productSlug}: ${r.issues.join("; ")}`;
        break;
      }
      if (r.product.slug !== row.productSlug) {
        invalid = `${row.productSlug}: payload slug ${r.product.slug}`;
        break;
      }
      publishes.push(r.product);
    }
    if (invalid) {
      report.skipped.push({ decisionId, reason: invalid });
      continue;
    }

    const touched = new Set<CategorySlug>();
    const newcomers = new Set<string>();
    for (const row of rows) {
      if (row.action === "unpublish") {
        const prev = live.get(row.productSlug);
        if (prev) {
          live.delete(row.productSlug);
          report.hidden.push(row.productSlug);
          touched.add(prev.category);
        }
        continue;
      }
      const next = publishes.find((p) => p.slug === row.productSlug);
      if (!next) continue;
      const prev = live.get(next.slug);
      if (prev) touched.add(prev.category);
      live.set(next.slug, prev ? mergeOnto(prev, next) : next);
      touched.add(next.category);
      newcomers.add(next.slug);
      report.published.push(next.slug);
    }

    for (const category of touched) {
      for (;;) {
        const inCat = [...live.values()].filter((p) => p.category === category);
        if (inCat.length <= CATEGORY_MAX) break;
        const newcomer = inCat.find((p) => newcomers.has(p.slug));
        const pool = rank(inCat.filter((p) => !newcomers.has(p.slug)));
        const victim = suggestDisplacement(pool, newcomer?.origin.kind ?? "netizen");
        if (!victim) break;
        live.delete(victim.slug);
        report.evicted.push(victim.slug);
      }
    }
  }

  return { products: [...live.values()], report };
}
