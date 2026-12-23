/**
 * Client-safe display models. Built on the server; contain no composite scores, trust inputs or
 * raw affiliate destinations (outbound links always go through /go/[slug]).
 */
import type { CategorySlug, Network, SourceQuote } from "./types";

export interface TalentRef {
  slug: string;
  name: string;
  shortName: string;
  portrait: string;
}

export interface ProductRef {
  slug: string;
  name: string;
  priceIdr: number;
  image: string;
}

export interface BuyOption {
  network: Network;
  label: string;
  /** Primary = optimizer's highest Net Expected Payout healthy route. */
  primary: boolean;
}

export interface ProductView {
  slug: string;
  name: string;
  brand: string;
  category: CategorySlug;
  categoryName: string;
  priceIdr: number;
  image: string;
  /** Rank within category (1-based). */
  rank: number;
  originTalent: TalentRef | null;
  vouch: string;
  talentNote?: string;
  /** Display upvote count (valid seeded + live). */
  upvotes: number;
  skipIf: string;
  quotes: SourceQuote[];
  episode: { slug: string; title: string; timestampSec?: number } | null;
  buyOptions: BuyOption[];
  cheaper: ProductRef | null;
  upgrade: ProductRef | null;
  lockers: TalentRef[];
  isPitchBoy: boolean;
}

export interface SearchEntry {
  slug: string;
  name: string;
  brand: string;
  category: CategorySlug;
  categoryName: string;
  priceIdr: number;
  image: string;
  origin: string;
  tags: string[];
}

/** Header mega-menu payload (built once on the server, passed to the client header). */
export interface NavData {
  categories: { slug: CategorySlug; name: string }[];
  talents: (TalentRef & { role: string })[];
  spotlight: (ProductRef & { vouch: string; categoryName: string }) | null;
}
