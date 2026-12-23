import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { parseCatalogOverrides } from "@/domains/catalog/overrides";
import type { Network, RouteHealth } from "@/domains/catalog/types";
import { log } from "@/lib/log";
import type { StagingCandidate } from "@/domains/taste-gate/staging";
import type {
  CatalogOverride,
  ClickRecord,
  DemandRequest,
  EventRecord,
  LinkHealthRecord,
  LinkReport,
  QueueAction,
  QueueDecision,
  Store,
  UpvoteAggregate,
  UpvoteRecord,
} from "./types";

/**
 * Supabase (PostgREST over HTTPS) implementation of the Store. Stateless HTTP fits serverless:
 * no TCP pool to exhaust per Vercel instance. Runs only with the service-role client (RLS denies
 * anon/authenticated on every table used here). Schema: supabase/migrations/0001 + 0002.
 */
export class SupabaseStore implements Store {
  readonly kind = "supabase" as const;

  constructor(private readonly db: SupabaseClient) {}

  private static check(op: string, error: { message: string } | null) {
    if (error) throw new Error(`supabase ${op} gagal: ${error.message}`);
  }

  async appendClick(r: ClickRecord) {
    const { error } = await this.db.from("click_logs").insert({
      click_id: r.clickId,
      product_slug: r.productSlug,
      network: r.network,
      ref: r.ref ?? null,
      src: r.src ?? null,
      cat: r.cat ?? null,
      clip: r.clip ?? null,
      session_hash: r.sessionHash,
      is_bot: r.isBot,
      referer_host: r.refererHost ?? null,
      clicked_at: r.at,
    });
    SupabaseStore.check("click insert", error);
  }

  async appendEvents(rows: EventRecord[]) {
    if (rows.length === 0) return;
    const { error } = await this.db.from("telemetry_events").insert(
      rows.map((r) => ({
        event_type: r.type,
        product_slug: r.productSlug ?? null,
        talent_slug: r.talent ?? null,
        category_slug: r.category ?? null,
        src: r.src ?? null,
        session_hash: r.sessionHash,
        is_bot: r.isBot,
        occurred_at: r.at,
      })),
    );
    SupabaseStore.check("events insert", error);
  }

  async insertUpvote(r: UpvoteRecord) {
    const { data, error } = await this.db
      .from("product_upvotes")
      .upsert(
        {
          product_slug: r.productSlug,
          voter_hash: r.voterHash,
          subnet_hash: r.subnetHash,
          turnstile_ok: r.turnstileOk,
          engaged: r.engaged,
          engagement_weight: r.weight,
          quarantined: r.quarantined,
          created_at: r.at,
        },
        { onConflict: "product_slug,voter_hash", ignoreDuplicates: true },
      )
      .select("id");
    SupabaseStore.check("upvote insert", error);
    return { inserted: (data ?? []).length > 0 };
  }

  async countUpvotesSince(filter: { productSlug?: string; subnetHash?: string; freshOnly?: boolean }, sinceMs: number) {
    let q = this.db
      .from("product_upvotes")
      .select("id", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - sinceMs).toISOString());
    if (filter.productSlug) q = q.eq("product_slug", filter.productSlug);
    if (filter.subnetHash) q = q.eq("subnet_hash", filter.subnetHash);
    if (filter.freshOnly) q = q.eq("engaged", false);
    const { count, error } = await q;
    SupabaseStore.check("upvote count", error);
    return count ?? 0;
  }

  async upvoteAggregates() {
    const { data, error } = await this.db.rpc("upvote_aggregates");
    SupabaseStore.check("upvote aggregates", error);
    const rows = (data ?? []) as { product_slug: string; weighted: number | string; vote_count: number }[];
    return new Map<string, UpvoteAggregate>(rows.map((r) => [r.product_slug, { weighted: Number(r.weighted), count: Number(r.vote_count) }]));
  }

  async appendRequest(r: DemandRequest) {
    const { error } = await this.db
      .from("demand_requests")
      .insert({ id: r.id, query: r.query, note: r.note ?? null, contact: r.contact ?? null, session_hash: r.sessionHash, created_at: r.at });
    SupabaseStore.check("request insert", error);
  }

  async appendReport(r: LinkReport) {
    const { error } = await this.db.from("link_reports").insert({
      id: r.id,
      product_slug: r.productSlug,
      kind: r.kind,
      network: r.network ?? null,
      note: r.note ?? null,
      session_hash: r.sessionHash,
      created_at: r.at,
    });
    SupabaseStore.check("report insert", error);
  }

  /** Atomic: ensures the candidate row, records the decision and writes the publish ledger (0002). */
  async appendDecision(r: QueueDecision, candidate: StagingCandidate) {
    const { error } = await this.db.rpc("record_queue_decision", { p_decision: r, p_candidate: candidate });
    SupabaseStore.check("queue decision", error);
  }

  async listDecisions() {
    const { data, error } = await this.db
      .from("queue_decisions")
      .select("id, candidate_id, action, displace_product_slug, note, edits_json, editor, decided_at")
      .order("decided_at", { ascending: true })
      .limit(5000);
    SupabaseStore.check("decisions select", error);
    const rows = (data ?? []) as {
      id: string;
      candidate_id: string;
      action: QueueAction;
      displace_product_slug: string | null;
      note: string | null;
      edits_json: QueueDecision["edits"] | null;
      editor: string;
      decided_at: string;
    }[];
    return rows.map((r) => ({
      id: r.id,
      candidateId: r.candidate_id,
      action: r.action,
      displaceSlug: r.displace_product_slug ?? undefined,
      note: r.note ?? undefined,
      edits: r.edits_json ?? undefined,
      editor: r.editor,
      at: new Date(r.decided_at).toISOString(),
    }));
  }

  /** Service-role read of the publish ledger (RLS default-deny for anon/authenticated). */
  async listCatalogOverrides(): Promise<CatalogOverride[]> {
    const { data, error } = await this.db
      .from("catalog_overrides")
      .select("id, decision_id, candidate_id, product_slug, category, origin, action, payload, editor, created_at")
      .order("id", { ascending: true })
      .limit(CATALOG_OVERRIDES_LIMIT);
    SupabaseStore.check("catalog overrides select", error);
    return toOverrides((data ?? []) as OverrideRow[]);
  }

  async saveLinkHealth(rows: LinkHealthRecord[]) {
    if (rows.length === 0) return;
    const { error } = await this.db.from("link_health_checks").insert(
      rows.map((r) => ({ product_slug: r.productSlug, network: r.network, health: r.health, http_status: r.httpStatus ?? null, detail: r.detail, checked_at: r.checkedAt })),
    );
    SupabaseStore.check("link health insert", error);
  }

  async latestLinkHealth() {
    const { data, error } = await this.db.rpc("latest_link_health");
    SupabaseStore.check("link health select", error);
    const rows = (data ?? []) as { product_slug: string; network: Network; health: RouteHealth; http_status: number | null; detail: string; checked_at: string }[];
    return rows.map((r) => ({
      productSlug: r.product_slug,
      network: r.network,
      health: r.health,
      httpStatus: r.http_status ?? undefined,
      detail: r.detail,
      checkedAt: new Date(r.checked_at).toISOString(),
    }));
  }
}

/** Ledger rows read per request. Append-only and tiny (≤ 2 rows per Approve/Displace). */
export const CATALOG_OVERRIDES_LIMIT = 10_000;

export interface OverrideRow {
  id: number | string;
  decision_id: string;
  candidate_id: string;
  product_slug: string;
  category: string;
  origin: string;
  action: string;
  payload: unknown;
  editor: string;
  created_at: string | Date;
}

/** DB rows → validated ledger entries (shared by the Supabase and Postgres stores). */
export function toOverrides(rows: readonly OverrideRow[]): CatalogOverride[] {
  const { rows: parsed, dropped } = parseCatalogOverrides(
    rows.map((r) => ({
      seq: Number(r.id),
      decisionId: r.decision_id,
      candidateId: r.candidate_id,
      productSlug: r.product_slug,
      category: r.category,
      origin: r.origin,
      action: r.action,
      payload: r.payload,
      editor: r.editor,
      at: new Date(r.created_at).toISOString(),
    })),
  );
  if (dropped.length) log("warn", "store.catalog_overrides_dropped", { count: dropped.length, first: dropped[0] });
  return parsed;
}
