import type { Network, RouteHealth } from "@/domains/catalog/types";
import type { CatalogOverride } from "@/domains/catalog/overrides";
import type { StagingCandidate } from "@/domains/taste-gate/staging";

export type { CatalogOverride };

export interface ClickRecord {
  clickId: string;
  productSlug: string;
  network: Network;
  ref?: string;
  src?: string;
  cat?: string;
  clip?: string;
  sessionHash: string;
  isBot: boolean;
  refererHost?: string;
  at: string;
}

export const EVENT_TYPES = ["page_view", "card_impression", "detail_view", "filter_change", "search", "share"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export interface EventRecord {
  type: EventType;
  productSlug?: string;
  talent?: string;
  category?: string;
  src?: string;
  sessionHash: string;
  isBot: boolean;
  at: string;
}

export interface UpvoteRecord {
  productSlug: string;
  voterHash: string;
  subnetHash: string;
  turnstileOk: boolean;
  weight: number;
  quarantined: boolean;
  engaged: boolean;
  at: string;
}

export interface DemandRequest {
  id: string;
  query: string;
  note?: string;
  contact?: string;
  sessionHash: string;
  at: string;
}

export const REPORT_KINDS = ["link_rusak", "harga_beda", "stok_habis", "lainnya"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export interface LinkReport {
  id: string;
  productSlug: string;
  kind: ReportKind;
  network?: Network;
  note?: string;
  sessionHash: string;
  at: string;
}

export const QUEUE_ACTIONS = ["approve", "edit", "reject", "displace"] as const;
export type QueueAction = (typeof QUEUE_ACTIONS)[number];

export interface QueueDecision {
  id: string;
  candidateId: string;
  action: QueueAction;
  displaceSlug?: string;
  note?: string;
  edits?: { name?: string; priceIdr?: number; category?: string; vouch?: string };
  editor: string;
  at: string;
}

export interface LinkHealthRecord {
  productSlug: string;
  network: Network;
  health: RouteHealth;
  httpStatus?: number;
  detail: string;
  checkedAt: string;
}

export interface UpvoteAggregate {
  weighted: number;
  count: number;
}

export interface Store {
  readonly kind: "supabase" | "postgres" | "file";
  appendClick(r: ClickRecord): Promise<void>;
  appendEvents(r: EventRecord[]): Promise<void>;
  /** Inserts unless (productSlug, voterHash) already exists. */
  insertUpvote(r: UpvoteRecord): Promise<{ inserted: boolean }>;
  countUpvotesSince(filter: { productSlug?: string; subnetHash?: string; freshOnly?: boolean }, sinceMs: number): Promise<number>;
  upvoteAggregates(): Promise<Map<string, UpvoteAggregate>>;
  appendRequest(r: DemandRequest): Promise<void>;
  appendReport(r: LinkReport): Promise<void>;
  /** `candidate` is the reviewed StagingCandidate (seed or live); DB stores persist it with the decision. */
  appendDecision(r: QueueDecision, candidate: StagingCandidate): Promise<void>;
  listDecisions(): Promise<QueueDecision[]>;
  /** Append-only publish ledger written by Approve / Displace, in insert order (0002 catalog_overrides). */
  listCatalogOverrides(): Promise<CatalogOverride[]>;
  saveLinkHealth(r: LinkHealthRecord[]): Promise<void>;
  latestLinkHealth(): Promise<LinkHealthRecord[]>;
}
