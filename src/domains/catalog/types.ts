export const CATEGORY_SLUGS = ["wellness", "sleeping", "fashion", "electronics-gadgets"] as const;
export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const TALENT_SLUGS = [
  "ole-alatas",
  "hanif-thamrin",
  "basya",
  "karim-nasar",
  "ali-reds-history",
  "bang-gundo",
  "dolly",
  "hasan",
  "nuggy",
] as const;
export type TalentSlug = (typeof TALENT_SLUGS)[number];

export const NETWORKS = [
  "pitch_boy",
  "direct_brand",
  "tiktok_shop",
  "shopee_xtra",
  "shopee_standard",
  "involve_asia",
  "tokopedia",
] as const;
export type Network = (typeof NETWORKS)[number];

export type RouteHealth = (typeof ROUTE_HEALTH)[number];

export const PRICE_TIERS = ["under-100k", "100k-300k", "300k-1m", "over-1m"] as const;
export type PriceTier = (typeof PRICE_TIERS)[number];

export interface Category {
  slug: CategorySlug;
  name: string;
  /** Short pill label (hero bento): "Gadgets" for Electronics & Gadgets. */
  shortName: string;
  tagline: string;
  description: string;
}

export interface Talent {
  slug: TalentSlug;
  name: string;
  /** Possessive used in origin pills: "Ole's Pick". */
  shortName: string;
  role: string;
  bio: string;
  /** Face-centred crop that survives a 60×64 rounded-square frame. */
  portrait: string;
}

/** One monetisation route for a product. Destination is always a full URL on an allowlisted host. */
export interface AffiliateRoute {
  network: Network;
  /** Marketplace/store label shown on multi-marketplace Beli buttons. */
  label: string;
  url: string;
  /** Commission rate (0–1) for % based networks; Pitch Boy uses owned margin. */
  rate: number;
  /** Shopee XTRA seller layer rate (uncapped), on top of the capped base. */
  xtraRate?: number;
  /** Platform cap on the base commission per order (IDR). */
  capIdr?: number;
  health: RouteHealth;
}

export const SOURCE_PLATFORMS = ["x", "reddit", "tiktok", "threads", "youtube", "kaskus"] as const;
export type SourcePlatform = (typeof SOURCE_PLATFORMS)[number];

export const ROUTE_HEALTH = ["healthy", "oos", "dead", "xtra_dropped"] as const;

export interface SourceQuote {
  platform: SourcePlatform;
  handle: string;
  text: string;
  url: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
}

export type Origin = { kind: "talent"; talent: TalentSlug } | { kind: "netizen" };

export interface TrustInputs {
  /** 0–1: strength of talent vouch (long-term usage receipts, multiple talents). 0 for netizen picks. */
  talentVouch: number;
  /** Independent, aged accounts vouching with zero buzzer cluster (backend only). */
  organicAccounts: number;
}

export interface CommunitySeed {
  /** Valid, weighted upvotes carried over from launch seeding. */
  upvotes: number;
  /** Engaged sessions (detail view / filter use) that could have upvoted. */
  engagedSessions: number;
}

export interface Product {
  slug: string;
  name: string;
  brand: string;
  category: CategorySlug;
  priceIdr: number;
  image: string;
  origin: Origin;
  /** Talents whose locker carries this item (origin talent first). */
  lockers: TalentSlug[];
  /** 1-line human vouch shown on storefront rows. */
  vouch: string;
  /** First-person note shown in talent lockers. */
  talentNote?: string;
  /** Honesty caveat: "Skip kalau …". */
  skipIf: string;
  quotes: SourceQuote[];
  episode?: string;
  routes: AffiliateRoute[];
  trust: TrustInputs;
  community: CommunitySeed;
  alternatives?: { cheaper?: string; upgrade?: string };
  /** Search facets / synonyms (Indonesian everyday words). */
  tags: string[];
  isPitchBoy?: boolean;
  /** ISO date the item went live. */
  addedAt: string;
}

export interface EpisodeItem {
  product: string;
  /** Seconds into the video where the item appears. */
  timestampSec: number;
  note: string;
}

export interface Episode {
  slug: string;
  title: string;
  show: string;
  talents: TalentSlug[];
  /** YouTube video id — placeholder until linked to the real upload. */
  youtubeId: string;
  publishedAt: string;
  items: EpisodeItem[];
}

export interface RankedProduct extends Product {
  rank: number;
  score: number;
}
