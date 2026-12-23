/**
 * Non-gamifiable Composite Rank Score (ARCHITECTURE.md §8.2). Backend only — never rendered on
 * storefront surfaces (CLAUDE.md §1.6).
 *
 *   score = 100 × (0.6 × baseTrust + 0.4 × community)
 *   baseTrust = 1 − (1 − 0.85·talentVouch) × (1 − organicSaturation)   // probabilistic OR
 *   organicSaturation = 1 − e^(−organicAccounts / 10)
 *   community = WilsonLowerBound(validUpvotes, engagedSessions) / max over category
 */
import type { Product } from "@/domains/catalog/types";

export const WEIGHTS = { baseTrust: 0.6, community: 0.4 } as const;
const Z = 1.96;
/** Smoothing prior: every product starts with a few virtual neutral sessions. */
const PRIOR_SESSIONS = 20;
const PRIOR_UPVOTES = 2;

export function wilsonLowerBound(positive: number, total: number, z = Z): number {
  const n = total + PRIOR_SESSIONS;
  const pos = Math.min(positive + PRIOR_UPVOTES, n);
  if (n <= 0) return 0;
  const p = pos / n;
  const z2 = z * z;
  const centre = p + z2 / (2 * n);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n);
  return Math.max(0, (centre - margin) / (1 + z2 / n));
}

export function organicSaturation(accounts: number): number {
  return 1 - Math.exp(-Math.max(0, accounts) / 10);
}

export function baseTrust(talentVouch: number, organicAccounts: number): number {
  const tv = Math.min(1, Math.max(0, talentVouch));
  return 1 - (1 - 0.85 * tv) * (1 - organicSaturation(organicAccounts));
}

export interface CommunitySignal {
  /** Sum of upvote weights (quarantined = 0, cold drive-by = 0.25, engaged = 1). */
  weightedUpvotes: number;
  engagedSessions: number;
}

export interface ScoredProduct<T> {
  item: T;
  score: number;
  baseTrust: number;
  community: number;
}

/**
 * Score and rank a set of products (normally one category). `live` adds validated live upvotes
 * on top of the seeded community signal.
 */
export function rankProducts<T extends Pick<Product, "slug" | "trust" | "community">>(
  items: readonly T[],
  live: ReadonlyMap<string, CommunitySignal> = new Map(),
): ScoredProduct<T>[] {
  const withWilson = items.map((item) => {
    const l = live.get(item.slug);
    const upvotes = item.community.upvotes + (l?.weightedUpvotes ?? 0);
    const sessions = item.community.engagedSessions + (l?.engagedSessions ?? 0);
    return { item, wilson: wilsonLowerBound(upvotes, Math.max(sessions, upvotes)) };
  });
  const maxWilson = Math.max(1e-9, ...withWilson.map((w) => w.wilson));

  return withWilson
    .map(({ item, wilson }) => {
      const bt = baseTrust(item.trust.talentVouch, item.trust.organicAccounts);
      const community = wilson / maxWilson;
      const score = 100 * (WEIGHTS.baseTrust * bt + WEIGHTS.community * community);
      return { item, score: Math.round(score * 100) / 100, baseTrust: bt, community };
    })
    .sort((a, b) => b.score - a.score || a.item.slug.localeCompare(b.item.slug));
}
