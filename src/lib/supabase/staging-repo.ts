/**
 * Supabase Postgres staging repository for `staging_candidates` (supabase/migrations/0002).
 *
 * Pure module (no `server-only`, no env, no fs): imported by the Next server through
 * src/domains/taste-gate/store.ts AND by scripts/ingest-treg.mjs via jiti. The table access sits
 * behind a tiny port so the read-modify-write logic is unit-tested without a database.
 *
 * Concurrency model (serverless, many instances): new rows are INSERTed (never upserted), so a
 * colliding id or a retried Telegram update (unique telegram_update_id) raises 23505 instead of
 * overwriting. On conflict we re-read and re-run the caller's pure mutation once, which then sees
 * the other writer's row and reports a duplicate. Changed existing rows are updated by id.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { QUEUE_FILE_MAX_ITEMS, StagingCandidateSchema, type StagingCandidate } from "@/domains/taste-gate/staging";

export const STAGING_TABLE = "staging_candidates";

export interface StagingRow {
  id: string;
  name: string;
  brand: string;
  category: string;
  price_idr: number;
  image: string | null;
  origin: "talent" | "netizen";
  talent: string | null;
  status: string;
  source_channel: string;
  payload: unknown;
  telegram_update_id: number | null;
  submitted_by: string | null;
  created_at?: string;
  updated_at?: string;
}

/** StagingCandidate → row. Columns are denormalised for indexes; `payload` is the source of truth. */
export function candidateToRow(c: StagingCandidate): StagingRow {
  return {
    id: c.id,
    name: c.name,
    brand: c.brand,
    category: c.category,
    price_idr: c.priceIdr,
    image: c.image === "" ? null : c.image,
    origin: c.origin,
    talent: c.talent ?? null,
    status: c.status,
    source_channel: c.sourceChannel,
    payload: c,
    telegram_update_id: c.ingest?.telegramUpdateId ?? null,
    submitted_by: c.ingest?.submittedBy ?? null,
  };
}

/** Row → validated candidate. Rows without a payload (decision placeholders) or invalid payloads are dropped. */
export function rowToCandidate(row: Pick<StagingRow, "id" | "payload">): { ok: true; candidate: StagingCandidate } | { ok: false; id: string; issues: string[] } {
  if (row.payload === null || row.payload === undefined) return { ok: false, id: row.id, issues: ["payload kosong"] };
  const parsed = StagingCandidateSchema.safeParse(row.payload);
  if (!parsed.success) return { ok: false, id: row.id, issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) };
  if (parsed.data.id !== row.id) return { ok: false, id: row.id, issues: [`payload.id ${parsed.data.id} ≠ row id`] };
  return { ok: true, candidate: parsed.data };
}

/* ---------- Port ---------- */
export interface StagingTablePort {
  /** Rows that carry a payload, newest first, capped. */
  selectAll(limit: number): Promise<Pick<StagingRow, "id" | "payload">[]>;
  /** Plain INSERT. `conflict: true` on unique violation (id or telegram_update_id). */
  insert(rows: StagingRow[]): Promise<{ conflict: boolean }>;
  update(row: StagingRow): Promise<void>;
}

export class StagingConflictError extends Error {
  constructor() {
    super("staging_candidates: konflik penulisan berulang");
  }
}

export type StagingMutation<T> = (items: StagingCandidate[]) => { items: StagingCandidate[] | null; result: T };

export interface StagingRepo {
  readonly backend: "supabase" | "file";
  list(): Promise<StagingCandidate[]>;
  mutate<T>(fn: StagingMutation<T>): Promise<T>;
}

export interface ListReport {
  items: StagingCandidate[];
  dropped: { id: string; issues: string[] }[];
}

export class SupabaseStagingRepo implements StagingRepo {
  readonly backend = "supabase" as const;

  constructor(
    private readonly port: StagingTablePort,
    private readonly onDropped: (d: ListReport["dropped"]) => void = () => undefined,
  ) {}

  async listWithReport(): Promise<ListReport> {
    const rows = await this.port.selectAll(QUEUE_FILE_MAX_ITEMS);
    const items: StagingCandidate[] = [];
    const dropped: ListReport["dropped"] = [];
    for (const row of rows) {
      const r = rowToCandidate(row);
      if (r.ok) items.push(r.candidate);
      else if (row.payload !== null && row.payload !== undefined) dropped.push({ id: r.id, issues: r.issues });
    }
    return { items, dropped };
  }

  async list(): Promise<StagingCandidate[]> {
    const { items, dropped } = await this.listWithReport();
    if (dropped.length) this.onDropped(dropped);
    return items;
  }

  async mutate<T>(fn: StagingMutation<T>): Promise<T> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const before = await this.list();
      const snapshot = new Map(before.map((c) => [c.id, JSON.stringify(c)]));
      const { items, result } = fn([...before]);
      if (!items) return result;

      const inserts: StagingRow[] = [];
      const updates: StagingRow[] = [];
      for (const c of items) {
        const prev = snapshot.get(c.id);
        if (prev === undefined) inserts.push(candidateToRow(c));
        else if (prev !== JSON.stringify(c)) updates.push(candidateToRow(c));
      }
      if (inserts.length) {
        const { conflict } = await this.port.insert(inserts);
        if (conflict) continue; // another writer won: re-read and let `fn` see its row
      }
      for (const row of updates) await this.port.update(row);
      return result;
    }
    throw new StagingConflictError();
  }
}

/* ---------- supabase-js adapter ---------- */
const UNIQUE_VIOLATION = "23505";

export function supabaseStagingPort(client: SupabaseClient): StagingTablePort {
  return {
    async selectAll(limit) {
      const { data, error } = await client
        .from(STAGING_TABLE)
        .select("id, payload")
        .not("payload", "is", null)
        .order("updated_at", { ascending: false })
        .limit(limit);
      if (error) throw new Error(`staging select gagal: ${error.message}`);
      return (data ?? []) as Pick<StagingRow, "id" | "payload">[];
    },
    async insert(rows) {
      const { error } = await client.from(STAGING_TABLE).insert(rows);
      if (!error) return { conflict: false };
      if (error.code === UNIQUE_VIOLATION) return { conflict: true };
      throw new Error(`staging insert gagal: ${error.message}`);
    },
    async update(row) {
      const { id, ...rest } = row;
      const { error } = await client.from(STAGING_TABLE).update(rest).eq("id", id);
      if (error) throw new Error(`staging update gagal: ${error.message}`);
    },
  };
}
