/**
 * End-to-end over the real repository: Approve / Displace / Unpublish written through a Store land
 * in the live storefront reads (/, /c, /p, /talent, /api/search, /go all use these helpers).
 * Runs once against the local file store (.data/ fallback) and once against SupabaseStore with a
 * mocked supabase-js client that emulates `record_queue_decision` from migration 0002.
 */
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { products as seed } from "@/data/catalog";
import type { StagingCandidate } from "@/domains/taste-gate/staging";
import type { QueueDecision, Store } from "@/lib/store/types";
import { makeCandidate, makeDecision } from "./test-fixtures";

vi.mock("server-only", () => ({}));
const holder: { store: Store | null } = { store: null };
vi.mock("@/lib/store", () => ({
  store: () => {
    if (!holder.store) throw new Error("no store");
    return holder.store;
  },
}));

const { FileStore } = await import("@/lib/store/file-store");
const { SupabaseStore } = await import("@/lib/store/supabase-store");
const repo = await import("./repository");

/* ---------- Mocked Supabase: in-memory catalog_overrides + record_queue_decision ---------- */
interface LedgerRow {
  id: number;
  decision_id: string;
  candidate_id: string;
  product_slug: string;
  category: string;
  origin: string;
  action: "publish" | "unpublish";
  payload: Record<string, unknown>;
  editor: string;
  created_at: string;
}

class FakeSupabase {
  ledger: LedgerRow[] = [];
  decisions: unknown[] = [];
  private nextId = 1;
  fail = false;

  /** SQL `record_queue_decision` (0002) re-stated: same rows, same order, same payload shape. */
  private recordDecision(d: QueueDecision, c: StagingCandidate) {
    if (d.candidateId !== c.id) return { error: { message: "candidate mismatch" } };
    this.decisions.push(d);
    if (d.action === "approve" || d.action === "displace") {
      const edits = d.edits ?? {};
      const category = edits.category ?? c.category;
      const now = new Date().toISOString();
      const base = { decision_id: d.id, candidate_id: c.id, category, origin: c.origin, editor: d.editor, created_at: now };
      this.ledger.push({ ...base, id: this.nextId++, product_slug: c.id, action: "publish", payload: { ...structuredClone(c), edits } });
      if (d.action === "displace" && d.displaceSlug) {
        this.ledger.push({ ...base, id: this.nextId++, product_slug: d.displaceSlug, action: "unpublish", payload: { replacedBy: c.id } });
      }
    }
    return { error: null };
  }

  /** Direct ledger insert (an unpublish written by an operator / future Unpublish action). */
  insertUnpublish(slug: string, category: string, origin: string) {
    this.ledger.push({
      id: this.nextId++, decision_id: `manual-${this.nextId}`, candidate_id: slug, product_slug: slug, category, origin,
      action: "unpublish", payload: {}, editor: "editor@example.com", created_at: new Date().toISOString(),
    });
  }

  async rpc(fn: string, args?: { p_decision: QueueDecision; p_candidate: StagingCandidate }) {
    if (fn === "record_queue_decision" && args) return this.recordDecision(args.p_decision, args.p_candidate);
    return { data: [], error: null };
  }

  from(table: string) {
    const rows = () => (table === "catalog_overrides" ? structuredClone(this.ledger) : []);
    const query = {
      select: () => query,
      order: (col: string, opts: { ascending: boolean }) => {
        expect(col).toBe("id");
        expect(opts.ascending).toBe(true);
        return query;
      },
      limit: async () => (this.fail ? { data: null, error: { message: "boom" } } : { data: rows(), error: null }),
    };
    return query;
  }
}

/* ---------- Harness ---------- */
type Mode = { name: string; setup: () => Promise<{ store: Store; unpublish: (slug: string) => Promise<void>; breakLedger: () => Promise<void> }> };

let tmp: string | null = null;

const modes: Mode[] = [
  {
    name: "local file mode (.data/ fallback)",
    async setup() {
      tmp = await fs.mkdtemp(path.join(os.tmpdir(), "gp-live-"));
      const dir = tmp;
      const fresh = () => new FileStore(dir);
      const handle = { store: fresh() as Store };
      return {
        get store() {
          return handle.store;
        },
        async unpublish(slug) {
          const p = seed.find((x) => x.slug === slug) ?? (await repo.getLiveProductBySlug(slug))!;
          const ledger = await handle.store.listCatalogOverrides();
          const row = { seq: ledger.length, decisionId: `manual-${slug}`, candidateId: slug, productSlug: slug, category: p.category, origin: p.origin.kind, action: "unpublish", payload: {}, editor: "editor@example.com", at: new Date().toISOString() };
          await fs.appendFile(path.join(dir, "catalog-overrides.ndjson"), `${JSON.stringify(row)}\n`);
          handle.store = fresh(); // a new process / instance re-reads the file
          holder.store = handle.store;
        },
        async breakLedger() {
          handle.store.listCatalogOverrides = () => Promise.reject(new Error("EACCES"));
        },
      };
    },
  },
  {
    name: "mocked Supabase mode",
    async setup() {
      const fake = new FakeSupabase();
      const store = new SupabaseStore(fake as unknown as SupabaseClient);
      return {
        store,
        async unpublish(slug) {
          const p = (await repo.getLiveProductBySlug(slug))!;
          fake.insertUnpublish(slug, p.category, p.origin.kind);
        },
        async breakLedger() {
          fake.fail = true;
        },
      };
    },
  },
];

afterEach(async () => {
  holder.store = null;
  if (tmp) await fs.rm(tmp, { recursive: true, force: true });
  tmp = null;
});

const slugs = async () => (await repo.getAllProducts()).map((p) => p.slug);

describe.each(modes)("live catalog — $name", (mode) => {
  let h: Awaited<ReturnType<Mode["setup"]>>;
  beforeEach(async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    h = await mode.setup();
    holder.store = h.store;
  });

  it("serves the seed when the ledger is empty", async () => {
    const live = await repo.getLiveCatalog();
    expect(live.source).toBe("store");
    expect(live.products.map((p) => p.slug)).toEqual(seed.map((p) => p.slug));
  });

  it("Approve adds the item to every storefront read", async () => {
    const c = makeCandidate({ id: "approve-baru" });
    await h.store.appendDecision(makeDecision({ id: "d-approve", candidateId: c.id, action: "approve" }), c);

    expect(await slugs()).toContain(c.id);
    expect((await repo.getLiveProductBySlug(c.id))?.name).toBe(c.name); // /p/[slug] + /go/[slug]
    expect((await repo.getLiveCategoryProducts("wellness")).map((p) => p.slug)).toContain(c.id); // /c/wellness
    expect((await repo.getLiveTalentProducts("ole-alatas")).map((p) => p.slug)).toContain(c.id); // /talent/ole-alatas
    expect((await repo.getSearchIndex()).map((e) => e.slug)).toContain(c.id); // /api/search + Cmd-K
    const section = (await repo.getStorefront()).find((s) => s.category.slug === "wellness")!; // /
    expect(section.items.map((v) => v.slug)).toContain(c.id);
    expect(section.items).toHaveLength(10);
    expect((await repo.getProductView(c.id))?.buyOptions.length).toBeGreaterThan(0);
    expect((await repo.getLocker("ole-alatas")).map((v) => v.slug)).toContain(c.id);
  });

  it("Displace swaps out the displaced item atomically", async () => {
    const victim = [...seed].reverse().find((p) => p.category === "sleeping" && p.origin.kind === "netizen")!;
    const before = (await repo.getLiveCategoryProducts("sleeping")).length;
    const c = makeCandidate({ id: "displace-baru", category: "sleeping", origin: "netizen", talent: undefined });
    await h.store.appendDecision(makeDecision({ id: "d-displace", candidateId: c.id, action: "displace", displaceSlug: victim.slug }), c);

    const sleeping = (await repo.getLiveCategoryProducts("sleeping")).map((p) => p.slug);
    expect(sleeping).toContain(c.id);
    expect(sleeping).not.toContain(victim.slug);
    expect(sleeping).toHaveLength(before);
    expect(await repo.getLiveProductBySlug(victim.slug)).toBeUndefined(); // /p 404, /go 404
    expect(await repo.getProductView(victim.slug)).toBeNull();
    expect((await repo.getSearchIndex()).map((e) => e.slug)).not.toContain(victim.slug);
  });

  it("Unpublish hides the item from the storefront", async () => {
    const c = makeCandidate({ id: "unpublish-baru" });
    await h.store.appendDecision(makeDecision({ id: "d-pub", candidateId: c.id, action: "approve" }), c);
    expect(await slugs()).toContain(c.id);

    await h.unpublish(c.id);
    expect(await slugs()).not.toContain(c.id);
    expect(await repo.getLiveProductBySlug(c.id)).toBeUndefined();
    expect((await repo.getLiveTalentProducts("ole-alatas")).map((p) => p.slug)).not.toContain(c.id);

    const seedTarget = seed.find((p) => p.category === "fashion")!;
    await h.unpublish(seedTarget.slug);
    expect(await slugs()).not.toContain(seedTarget.slug);
  });

  it("Reject and Edit never touch the storefront", async () => {
    const c = makeCandidate({ id: "reject-baru" });
    await h.store.appendDecision(makeDecision({ id: "d-rej", candidateId: c.id, action: "reject" }), c);
    await h.store.appendDecision(makeDecision({ id: "d-edit", candidateId: c.id, action: "edit", edits: { name: "Nama Baru" } }), c);
    expect(await slugs()).toEqual(seed.map((p) => p.slug));
  });

  it("falls back to the seed if the ledger cannot be read", async () => {
    await h.breakLedger();
    const live = await repo.getLiveCatalog();
    expect(live.source).toBe("seed");
    expect(live.products).toHaveLength(seed.length);
  });
});
