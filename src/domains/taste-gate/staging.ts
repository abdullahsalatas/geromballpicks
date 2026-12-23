/**
 * Staging candidates: everything that waits in /admin/queue for a human Approve / Displace / Reject.
 * Sources: seed radar samples (src/data/queue-candidates.ts), the Treg ingest script
 * (scripts/ingest-treg.mjs) and Talent intake (Telegram webhook + /admin/intake). The live sources
 * share one file, `.data/queue-candidates.json` (QueueFile below). Nothing in here publishes.
 *
 * Pure module (no `server-only`, no fs): imported by the Next app AND by the Node ingest script.
 */
import { z } from "zod";
import { CATEGORY_SLUGS, NETWORKS, ROUTE_HEALTH, SOURCE_PLATFORMS, TALENT_SLUGS } from "@/domains/catalog/types";

/* ---------- Primitives ---------- */
export function isHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && u.username === "" && u.password === "";
  } catch {
    return false;
  }
}

/** next/image only optimises these hosts (next.config.ts). Anything else renders a plate. */
export const ALLOWED_IMAGE_HOSTS: ReadonlySet<string> = new Set(["images.unsplash.com"]);
export function isAllowedImage(raw: string): boolean {
  return isHttpsUrl(raw) && ALLOWED_IMAGE_HOSTS.has(new URL(raw).hostname);
}

export const httpsUrl = z.string().trim().max(2048).refine(isHttpsUrl, "Harus URL https");
export const isoDateTime = z.iso.datetime({ offset: true });

/** Lowercase ASCII slug, diacritics folded, max 80 chars. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Brand-aware identity key: "Shokz" + "Shokz OpenRun Pro 2" and "OpenRun Pro 2" collapse to one key. */
export function dedupeKey(brand: string, name: string): string {
  const b = slugify(brand);
  const n = slugify(name);
  if (!b) return n;
  return n === b || n.startsWith(`${b}-`) ? n : `${b}-${n}`;
}

/** Small deterministic hash (FNV-1a 32-bit, base36) for stable mention ids. */
export function shortHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/* ---------- Schemas ---------- */
export const AccountSchema = z.object({
  ageDays: z.number().int().min(0).max(36_500),
  followers: z.number().int().min(0),
  following: z.number().int().min(0),
  bio: z.string().max(500).default(""),
  topicDiversity: z.number().min(0).max(1),
});

export const MentionSchema = z.object({
  id: z.string().min(1).max(128),
  kind: z.enum(["praise", "regret"]),
  platform: z.enum(SOURCE_PLATFORMS),
  handle: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(2000),
  url: httpsUrl,
  postedAt: isoDateTime,
  account: AccountSchema,
});

export const RouteSchema = z.object({
  network: z.enum(NETWORKS),
  label: z.string().trim().min(1).max(40),
  url: httpsUrl,
  rate: z.number().min(0).max(1),
  xtraRate: z.number().min(0).max(1).optional(),
  capIdr: z.number().int().positive().optional(),
  health: z.enum(ROUTE_HEALTH).default("healthy"),
});

export const StoreCheckSchema = z.object({
  officialStore: z.string().trim().max(120).nullable(),
  officialStoreUrl: httpsUrl.optional(),
  priceToValue: z.string().trim().max(400).default(""),
  reputation: z.string().trim().max(400).default(""),
});

export const CounterScrapeSchema = z.object({
  queries: z.array(z.string().trim().min(1).max(60)).min(1).max(30),
  scrapedAt: isoDateTime,
});

export const STAGING_STATUSES = ["ready_for_review", "on_hold", "quarantined"] as const;
export const SOURCE_CHANNELS = ["treg_weekly", "yt_comment_demand", "producer_manual", "telegram_intake", "admin_intake"] as const;
export type SourceChannel = (typeof SOURCE_CHANNELS)[number];

export const CANDIDATE_ID = /^[a-z0-9-]+$/;

export const StagingCandidateSchema = z
  .object({
    id: z.string().regex(CANDIDATE_ID).max(96),
    name: z.string().trim().min(2).max(120),
    brand: z.string().trim().max(80),
    category: z.enum(CATEGORY_SLUGS),
    priceIdr: z.number().int().positive().max(100_000_000),
    /** "" or an allowlisted image URL. */
    image: z.string().max(2048).refine((v) => v === "" || isAllowedImage(v), "Host gambar tidak diizinkan"),
    origin: z.enum(["talent", "netizen"]),
    talent: z.enum(TALENT_SLUGS).optional(),
    status: z.enum(STAGING_STATUSES),
    sourceChannel: z.enum(SOURCE_CHANNELS),
    /** Editor-facing one-liner. */
    summary: z.string().trim().max(400),
    /** Suggested human vouch if approved (for Talent Picks: the talent's own 1-line quote). */
    suggestedVouch: z.string().trim().max(200),
    skipIf: z.string().trim().max(200).optional(),
    episode: z.string().trim().max(120).optional(),
    storeCheck: StoreCheckSchema,
    routes: z.array(RouteSchema).max(8),
    mentions: z.array(MentionSchema).max(300),
    counterScrape: CounterScrapeSchema.optional(),
    scrapedAt: isoDateTime,
    ingest: z
      .object({
        rawId: z.string().max(128).optional(),
        dedupeKey: z.string().max(200),
        firstSeenAt: isoDateTime,
        lastSeenAt: isoDateTime,
        runs: z.number().int().min(1),
        telegramUpdateId: z.number().int().optional(),
        /** Telegram user id or "admin" — never a name, phone or token. */
        submittedBy: z.string().max(40).optional(),
        /** Gate snapshot at ingest time; the queue re-evaluates live from the mentions. */
        gates: z.record(z.string(), z.boolean()).optional(),
      })
      .optional(),
  })
  .refine((c) => c.origin !== "talent" || Boolean(c.talent), { message: "Talent Pick wajib punya talent", path: ["talent"] });

export type StagingCandidate = z.output<typeof StagingCandidateSchema>;
export type StagingStatus = (typeof STAGING_STATUSES)[number];

export const QUEUE_FILE_VERSION = 1;
export const QUEUE_FILE_MAX_ITEMS = 500;

export interface QueueFile {
  version: typeof QUEUE_FILE_VERSION;
  updatedAt: string;
  items: StagingCandidate[];
}

/**
 * Tolerant reader for `.data/queue-candidates.json`: one malformed item never hides the rest.
 * Missing/empty file → empty queue.
 */
export function parseQueueFile(raw: unknown): { items: StagingCandidate[]; dropped: { index: number; issues: string[] }[] } {
  const items: StagingCandidate[] = [];
  const dropped: { index: number; issues: string[] }[] = [];
  const list = raw && typeof raw === "object" && Array.isArray((raw as { items?: unknown }).items) ? (raw as { items: unknown[] }).items : [];
  const seen = new Set<string>();
  list.slice(0, QUEUE_FILE_MAX_ITEMS).forEach((entry, index) => {
    const parsed = StagingCandidateSchema.safeParse(entry);
    if (!parsed.success) {
      dropped.push({ index, issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) });
      return;
    }
    if (seen.has(parsed.data.id)) {
      dropped.push({ index, issues: [`id duplikat: ${parsed.data.id}`] });
      return;
    }
    seen.add(parsed.data.id);
    items.push(parsed.data);
  });
  return { items, dropped };
}

export function serializeQueueFile(items: readonly StagingCandidate[], now: Date): string {
  const file: QueueFile = { version: QUEUE_FILE_VERSION, updatedAt: now.toISOString(), items: items.slice(0, QUEUE_FILE_MAX_ITEMS) };
  return `${JSON.stringify(file, null, 2)}\n`;
}

/** Returns an id not yet used by `taken`, suffixing -2, -3… when needed. */
export function uniqueId(base: string, taken: ReadonlySet<string>): string {
  const root = base.slice(0, 90).replace(/-+$/g, "") || "kandidat";
  if (!taken.has(root)) return root;
  for (let i = 2; i < 1000; i++) {
    const id = `${root}-${i}`;
    if (!taken.has(id)) return id;
  }
  return `${root}-${shortHash(`${root}${taken.size}`)}`;
}
