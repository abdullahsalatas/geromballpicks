/**
 * Treg ingest core: raw radar file → gated staging candidates merged into the live queue.
 * Pure (no fs, no clock reads): `scripts/ingest-treg.mjs` does the IO; tests call this directly.
 *
 * Never publishes. Every candidate, including quarantined ones, lands in /admin/queue with its
 * gate results so the editor can see why it was held.
 */
import { evaluateCandidate, verdictToStatus, type CandidateEvaluation, type ScrapedMention } from "@/domains/ingestion/authenticity";
import { TregRawCandidateSchema, TregRawFileSchema, type TregRawCandidate, type TregRawMention } from "@/domains/ingestion/treg-schema";
import { dedupeKey, isAllowedImage, shortHash, slugify, uniqueId, type StagingCandidate, type StagingStatus } from "@/domains/taste-gate/staging";

export interface CatalogRef {
  slug: string;
  name: string;
  brand: string;
}

export interface IngestContext {
  /** Published catalog: matches are skipped (already live). */
  catalog: readonly CatalogRef[];
  /** Seed queue items (src/data/queue-candidates.ts): matches are skipped. */
  seedQueue: readonly { id: string; name: string; brand: string }[];
  /** Current contents of .data/queue-candidates.json. */
  existing: readonly StagingCandidate[];
  now: Date;
  /** /go allowlist check for officialStoreUrl (gate d). */
  isAllowedStoreUrl: (url: string) => boolean;
}

export interface IngestReport {
  source: string;
  total: number;
  added: { id: string; status: StagingStatus }[];
  merged: { id: string; status: StagingStatus; newMentions: number }[];
  skippedCatalog: { rawId: string; matched: string }[];
  skippedQueue: { rawId: string; matched: string }[];
  invalid: { index: number; rawId?: string; issues: string[] }[];
}

export type IngestResult =
  | { ok: true; items: StagingCandidate[]; report: IngestReport }
  | { ok: false; error: string; issues: string[] };

function mentionId(m: TregRawMention): string {
  return m.id ? `m-${slugify(m.id).slice(0, 60) || shortHash(m.id)}` : `m-${shortHash(`${m.platform}|${m.url}|${m.handle}`)}`;
}

function toMention(m: TregRawMention, kind: ScrapedMention["kind"]): ScrapedMention {
  return { id: mentionId(m), kind, platform: m.platform, handle: m.handle, text: m.text, url: m.url, postedAt: m.postedAt, account: m.account };
}

/** Union by (platform, url, handle); newer copies replace older ones (fresh account stats). */
function mergeMentions(oldList: readonly ScrapedMention[], newList: readonly ScrapedMention[]): { list: ScrapedMention[]; added: number } {
  const key = (m: ScrapedMention) => `${m.kind}|${m.platform}|${m.url}|${m.handle.toLowerCase()}`;
  const map = new Map(oldList.map((m) => [key(m), m]));
  let added = 0;
  for (const m of newList) {
    if (!map.has(key(m))) added++;
    map.set(key(m), m);
  }
  // Ids must be unique inside a candidate (template clustering keys on them).
  const used = new Set<string>();
  const list = [...map.values()].map((m) => {
    const id = uniqueId(m.id, used);
    used.add(id);
    return id === m.id ? m : { ...m, id };
  });
  return { list, added };
}

function gateSnapshot(ev: CandidateEvaluation): Record<string, boolean> {
  return Object.fromEntries(Object.entries(ev.gates).map(([k, g]) => [k, g.pass]));
}

function defaultSummary(ev: CandidateEvaluation, raw: TregRawCandidate): string {
  const praise = ev.organicPraise.length;
  const where = ev.independentSurfaces.length ? ` di ${ev.independentSurfaces.join(", ")}` : "";
  return `${praise} testimoni organik${where}, ${ev.regret.length} keluhan dari counter-scrape. Radar ${raw.rawId}.`.slice(0, 400);
}

export function ingestTreg(rawFile: unknown, ctx: IngestContext): IngestResult {
  const file = TregRawFileSchema.safeParse(rawFile);
  if (!file.success) {
    return { ok: false, error: "Format treg-raw-candidates.json tidak valid", issues: file.error.issues.slice(0, 10).map((i) => `${i.path.join(".")}: ${i.message}`) };
  }
  const source = file.data.source;
  const nowIso = ctx.now.toISOString();
  const report: IngestReport = { source, total: file.data.candidates.length, added: [], merged: [], skippedCatalog: [], skippedQueue: [], invalid: [] };

  const catalogKeys = new Map<string, string>();
  for (const p of ctx.catalog) {
    catalogKeys.set(p.slug, p.slug);
    catalogKeys.set(dedupeKey(p.brand, p.name), p.slug);
  }
  const seedKeys = new Map<string, string>();
  for (const s of ctx.seedQueue) {
    seedKeys.set(s.id, s.id);
    seedKeys.set(dedupeKey(s.brand, s.name), s.id);
  }

  const items = [...ctx.existing];
  const taken = new Set<string>([...items.map((i) => i.id), ...ctx.seedQueue.map((s) => s.id)]);
  const seenThisRun = new Set<string>();

  file.data.candidates.forEach((entry, index) => {
    const parsed = TregRawCandidateSchema.safeParse(entry);
    if (!parsed.success) {
      const rawId = entry && typeof entry === "object" && typeof (entry as { rawId?: unknown }).rawId === "string" ? (entry as { rawId: string }).rawId : undefined;
      report.invalid.push({ index, rawId, issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) });
      return;
    }
    const raw = parsed.data;
    const key = dedupeKey(raw.brand, raw.name);
    if (!key) {
      report.invalid.push({ index, rawId: raw.rawId, issues: ["name: tidak bisa dibuat slug"] });
      return;
    }

    const catalogHit = catalogKeys.get(key) ?? catalogKeys.get(slugify(raw.name));
    if (catalogHit) {
      report.skippedCatalog.push({ rawId: raw.rawId, matched: catalogHit });
      return;
    }
    const seedHit = seedKeys.get(key);
    if (seedHit) {
      report.skippedQueue.push({ rawId: raw.rawId, matched: seedHit });
      return;
    }
    if (seenThisRun.has(key)) {
      report.skippedQueue.push({ rawId: raw.rawId, matched: `duplikat dalam file (${key})` });
      return;
    }
    seenThisRun.add(key);

    const existingIdx = items.findIndex((i) => i.ingest?.rawId === raw.rawId || i.ingest?.dedupeKey === key);
    const existing = existingIdx >= 0 ? items[existingIdx] : undefined;
    if (existing && existing.origin === "talent") {
      // A talent already logged it on shoot day: never overwrite a Talent Pick with radar data.
      report.skippedQueue.push({ rawId: raw.rawId, matched: existing.id });
      return;
    }

    const fresh = [
      ...raw.mentions.map((m) => toMention(m, m.kind)),
      ...(raw.counterScrape?.mentions ?? []).map((m) => toMention(m, "regret")),
    ];
    const { list: mentions, added: newMentions } = mergeMentions(existing?.mentions ?? [], fresh);

    const counterScrape = raw.counterScrape
      ? {
          queries: [...new Set([...(existing?.counterScrape?.queries ?? []), ...raw.counterScrape.queries])].slice(0, 30),
          scrapedAt: raw.counterScrape.scrapedAt,
        }
      : existing?.counterScrape;

    const id = existing?.id ?? uniqueId(`treg-${key}`, taken);
    taken.add(id);
    const ev = evaluateCandidate({ id, category: raw.category, mentions, storeCheck: raw.storeCheck, counterScrape }, undefined, ctx.isAllowedStoreUrl);
    const status = verdictToStatus(ev.verdict);

    const candidate: StagingCandidate = {
      id,
      name: raw.name,
      brand: raw.brand,
      category: raw.category,
      priceIdr: raw.priceIdr,
      image: raw.image && isAllowedImage(raw.image) ? raw.image : (existing?.image ?? ""),
      origin: "netizen",
      status,
      sourceChannel: source,
      summary: raw.summary ?? defaultSummary(ev, raw),
      suggestedVouch: raw.suggestedVouch ?? existing?.suggestedVouch ?? "",
      storeCheck: raw.storeCheck,
      routes: raw.routes.length ? raw.routes : (existing?.routes ?? []),
      mentions,
      counterScrape,
      scrapedAt: raw.scrapedAt,
      ingest: {
        rawId: raw.rawId,
        dedupeKey: key,
        firstSeenAt: existing?.ingest?.firstSeenAt ?? nowIso,
        lastSeenAt: nowIso,
        runs: (existing?.ingest?.runs ?? 0) + 1,
        gates: gateSnapshot(ev),
      },
    };

    if (existing) {
      items[existingIdx] = candidate;
      report.merged.push({ id, status, newMentions });
    } else {
      items.push(candidate);
      report.added.push({ id, status });
    }
  });

  return { ok: true, items, report };
}
