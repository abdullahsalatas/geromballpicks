import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { overridesForDecision, parseCatalogOverrides } from "@/domains/catalog/overrides";
import type { StagingCandidate } from "@/domains/taste-gate/staging";
import { log } from "@/lib/log";
import type {
  CatalogOverride,
  ClickRecord,
  DemandRequest,
  EventRecord,
  LinkHealthRecord,
  LinkReport,
  QueueDecision,
  Store,
  UpvoteAggregate,
  UpvoteRecord,
} from "./types";

type FileName = "clicks" | "events" | "upvotes" | "requests" | "reports" | "decisions" | "catalog-overrides" | "link-health";

/**
 * Append-only NDJSON store for local/dev and single-node deployments. Each record is one line;
 * files are read lazily into memory and appended on write. If the filesystem is read-only the
 * store keeps working in memory and logs a warning once.
 */
export class FileStore implements Store {
  readonly kind = "file" as const;
  private cache = new Map<FileName, unknown[]>();
  private loading = new Map<FileName, Promise<unknown[]>>();
  private readOnlyWarned = false;

  constructor(private readonly dir: string) {}

  private file(name: FileName) {
    return path.join(this.dir, `${name}.ndjson`);
  }

  private async load<T>(name: FileName): Promise<T[]> {
    const hit = this.cache.get(name);
    if (hit) return hit as T[];
    let pending = this.loading.get(name);
    if (!pending) {
      pending = fs
        .readFile(this.file(name), "utf8")
        .then((text) =>
          text
            .split("\n")
            .filter(Boolean)
            .flatMap((line) => {
              try {
                return [JSON.parse(line) as unknown];
              } catch {
                log("warn", "store.corrupt_line", { file: name });
                return [];
              }
            }),
        )
        .catch((err: NodeJS.ErrnoException) => {
          if (err.code !== "ENOENT") log("warn", "store.read_failed", { file: name, code: err.code });
          return [] as unknown[];
        });
      this.loading.set(name, pending);
    }
    const rows = await pending;
    this.cache.set(name, rows);
    this.loading.delete(name);
    return rows as T[];
  }

  private async append(name: FileName, rows: unknown[]) {
    if (rows.length === 0) return;
    const list = await this.load<unknown>(name);
    list.push(...rows);
    try {
      await fs.mkdir(this.dir, { recursive: true });
      await fs.appendFile(this.file(name), rows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
    } catch (err) {
      if (!this.readOnlyWarned) {
        this.readOnlyWarned = true;
        log("warn", "store.write_failed_memory_only", { file: name, code: (err as NodeJS.ErrnoException).code });
      }
    }
  }

  appendClick(r: ClickRecord) {
    return this.append("clicks", [r]);
  }
  appendEvents(r: EventRecord[]) {
    return this.append("events", r);
  }

  async insertUpvote(r: UpvoteRecord) {
    const rows = await this.load<UpvoteRecord>("upvotes");
    if (rows.some((u) => u.productSlug === r.productSlug && u.voterHash === r.voterHash)) return { inserted: false };
    await this.append("upvotes", [r]);
    return { inserted: true };
  }

  async countUpvotesSince(filter: { productSlug?: string; subnetHash?: string; freshOnly?: boolean }, sinceMs: number) {
    const since = Date.now() - sinceMs;
    const rows = await this.load<UpvoteRecord>("upvotes");
    return rows.filter(
      (u) =>
        Date.parse(u.at) >= since &&
        (!filter.productSlug || u.productSlug === filter.productSlug) &&
        (!filter.subnetHash || u.subnetHash === filter.subnetHash) &&
        (!filter.freshOnly || !u.engaged),
    ).length;
  }

  async upvoteAggregates() {
    const rows = await this.load<UpvoteRecord>("upvotes");
    const out = new Map<string, UpvoteAggregate>();
    for (const u of rows) {
      const agg = out.get(u.productSlug) ?? { weighted: 0, count: 0 };
      agg.weighted += u.quarantined ? 0 : u.weight;
      agg.count += 1;
      out.set(u.productSlug, agg);
    }
    return out;
  }

  appendRequest(r: DemandRequest) {
    return this.append("requests", [r]);
  }
  appendReport(r: LinkReport) {
    return this.append("reports", [r]);
  }
  /**
   * Mirrors `record_queue_decision`: the publish ledger rows are appended in one write, then the
   * decision. The candidate itself already lives in the seed list or the queue file; the ledger
   * carries a snapshot so later queue-file edits never change what was approved.
   */
  async appendDecision(r: QueueDecision, candidate: StagingCandidate) {
    const ledger = await this.load<unknown>("catalog-overrides");
    await this.append("catalog-overrides", overridesForDecision(r, candidate, ledger.length));
    await this.append("decisions", [r]);
  }
  async listDecisions() {
    return [...(await this.load<QueueDecision>("decisions"))];
  }
  async listCatalogOverrides(): Promise<CatalogOverride[]> {
    const { rows, dropped } = parseCatalogOverrides(await this.load<unknown>("catalog-overrides"));
    if (dropped.length) log("warn", "store.catalog_overrides_dropped", { count: dropped.length, first: dropped[0] });
    return rows;
  }
  saveLinkHealth(r: LinkHealthRecord[]) {
    return this.append("link-health", r);
  }
  async latestLinkHealth() {
    const rows = await this.load<LinkHealthRecord>("link-health");
    const latest = new Map<string, LinkHealthRecord>();
    for (const r of rows) {
      const key = `${r.productSlug}:${r.network}`;
      const prev = latest.get(key);
      if (!prev || prev.checkedAt <= r.checkedAt) latest.set(key, r);
    }
    return [...latest.values()];
  }
}
