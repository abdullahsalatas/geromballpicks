import "server-only";
import postgres from "postgres";
import type { Network, RouteHealth } from "@/domains/catalog/types";
import type { StagingCandidate } from "@/domains/taste-gate/staging";
import { CATALOG_OVERRIDES_LIMIT, toOverrides, type OverrideRow } from "./supabase-store";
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
 * Postgres implementation over DATABASE_URL (schema: supabase/migrations/0001 + 0002).
 * prepare:false keeps it compatible with Supabase's transaction pooler.
 */
export class PostgresStore implements Store {
  readonly kind = "postgres" as const;
  private sql: postgres.Sql;

  constructor(url: string) {
    this.sql = postgres(url, { prepare: false, max: 5, idle_timeout: 20, connect_timeout: 10 });
  }

  async appendClick(r: ClickRecord) {
    await this.sql`
      insert into click_logs (click_id, product_slug, network, ref, src, cat, clip, session_hash, is_bot, referer_host, clicked_at)
      values (${r.clickId}, ${r.productSlug}, ${r.network}, ${r.ref ?? null}, ${r.src ?? null}, ${r.cat ?? null},
              ${r.clip ?? null}, ${r.sessionHash}, ${r.isBot}, ${r.refererHost ?? null}, ${r.at})`;
  }

  async appendEvents(rows: EventRecord[]) {
    if (rows.length === 0) return;
    const values = rows.map((r) => ({
      event_type: r.type,
      product_slug: r.productSlug ?? null,
      talent_slug: r.talent ?? null,
      category_slug: r.category ?? null,
      src: r.src ?? null,
      session_hash: r.sessionHash,
      is_bot: r.isBot,
      occurred_at: r.at,
    }));
    await this.sql`insert into telemetry_events ${this.sql(values)}`;
  }

  async insertUpvote(r: UpvoteRecord) {
    const rows = await this.sql`
      insert into product_upvotes (product_slug, voter_hash, subnet_hash, turnstile_ok, engaged, engagement_weight, quarantined, created_at)
      values (${r.productSlug}, ${r.voterHash}, ${r.subnetHash}, ${r.turnstileOk}, ${r.engaged}, ${r.weight}, ${r.quarantined}, ${r.at})
      on conflict (product_slug, voter_hash) do nothing
      returning id`;
    return { inserted: rows.length > 0 };
  }

  async countUpvotesSince(filter: { productSlug?: string; subnetHash?: string; freshOnly?: boolean }, sinceMs: number) {
    const since = new Date(Date.now() - sinceMs).toISOString();
    const [row] = await this.sql<{ n: number }[]>`
      select count(*)::int as n from product_upvotes
      where created_at >= ${since}
        and (${filter.productSlug ?? null}::text is null or product_slug = ${filter.productSlug ?? null})
        and (${filter.subnetHash ?? null}::text is null or subnet_hash = ${filter.subnetHash ?? null})
        and (${filter.freshOnly ?? false} = false or engaged = false)`;
    return row?.n ?? 0;
  }

  async upvoteAggregates() {
    const rows = await this.sql<{ product_slug: string; weighted: string; count: number }[]>`
      select product_slug,
             coalesce(sum(case when quarantined then 0 else engagement_weight end), 0) as weighted,
             count(*)::int as count
      from product_upvotes group by product_slug`;
    return new Map<string, UpvoteAggregate>(rows.map((r) => [r.product_slug, { weighted: Number(r.weighted), count: r.count }]));
  }

  async appendRequest(r: DemandRequest) {
    await this.sql`
      insert into demand_requests (id, query, note, contact, session_hash, created_at)
      values (${r.id}, ${r.query}, ${r.note ?? null}, ${r.contact ?? null}, ${r.sessionHash}, ${r.at})`;
  }

  async appendReport(r: LinkReport) {
    await this.sql`
      insert into link_reports (id, product_slug, kind, network, note, session_hash, created_at)
      values (${r.id}, ${r.productSlug}, ${r.kind}, ${r.network ?? null}, ${r.note ?? null}, ${r.sessionHash}, ${r.at})`;
  }

  /** Same atomic SQL function as the Supabase store (0002 record_queue_decision). */
  async appendDecision(r: QueueDecision, candidate: StagingCandidate) {
    await this.sql`select public.record_queue_decision(${this.sql.json(r as unknown as postgres.JSONValue)}, ${this.sql.json(candidate as unknown as postgres.JSONValue)})`;
  }

  async listDecisions() {
    const rows = await this.sql<
      { id: string; candidate_id: string; action: QueueAction; displace_product_slug: string | null; note: string | null; edits_json: QueueDecision["edits"] | null; editor: string; decided_at: Date }[]
    >`select id, candidate_id, action, displace_product_slug, note, edits_json, editor, decided_at from queue_decisions order by decided_at`;
    return rows.map((r) => ({
      id: r.id,
      candidateId: r.candidate_id,
      action: r.action,
      displaceSlug: r.displace_product_slug ?? undefined,
      note: r.note ?? undefined,
      edits: r.edits_json ?? undefined,
      editor: r.editor,
      at: r.decided_at.toISOString(),
    }));
  }

  async listCatalogOverrides(): Promise<CatalogOverride[]> {
    const rows = await this.sql<OverrideRow[]>`
      select id, decision_id, candidate_id, product_slug, category, origin, action, payload, editor, created_at
      from catalog_overrides order by id limit ${CATALOG_OVERRIDES_LIMIT}`;
    return toOverrides(rows);
  }

  async saveLinkHealth(rows: LinkHealthRecord[]) {
    if (rows.length === 0) return;
    const values = rows.map((r) => ({
      product_slug: r.productSlug,
      network: r.network,
      health: r.health,
      http_status: r.httpStatus ?? null,
      detail: r.detail,
      checked_at: r.checkedAt,
    }));
    await this.sql`insert into link_health_checks ${this.sql(values)}`;
  }

  async latestLinkHealth() {
    const rows = await this.sql<{ product_slug: string; network: Network; health: RouteHealth; http_status: number | null; detail: string; checked_at: Date }[]>`
      select distinct on (product_slug, network) product_slug, network, health, http_status, detail, checked_at
      from link_health_checks order by product_slug, network, checked_at desc`;
    return rows.map((r) => ({
      productSlug: r.product_slug,
      network: r.network,
      health: r.health,
      httpStatus: r.http_status ?? undefined,
      detail: r.detail,
      checkedAt: r.checked_at.toISOString(),
    }));
  }
}
