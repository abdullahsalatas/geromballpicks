/**
 * Treg raw candidate file — the contract between the Treg/YT radar miners and the ingest script.
 *
 * Location: `.data/treg-raw-candidates.json` (gitignored; example in
 * `scripts/fixtures/treg-raw-candidates.example.json`). Consumed by `scripts/ingest-treg.mjs`, which
 * runs every candidate through the 4-gate engine (`authenticity.ts`) and merges the result into
 * `.data/queue-candidates.json` for /admin/queue. Scrapers are radar-only: nothing here publishes.
 *
 * ```jsonc
 * {
 *   "version": 1,
 *   "generatedAt": "2026-12-22T03:00:00+07:00",
 *   "source": "treg_weekly",                 // or "yt_comment_demand"
 *   "candidates": [{
 *     "rawId": "treg-2026w51-0007",          // stable id from the miner, used for re-run merges
 *     "name": "OpenRun Pro 2", "brand": "Shokz",
 *     "category": "electronics-gadgets",      // wellness | sleeping | fashion | electronics-gadgets
 *     "priceIdr": 2999000,
 *     "image": "https://images.unsplash.com/…", // optional; non-allowlisted hosts are dropped
 *     "summary": "…", "suggestedVouch": "…",   // optional editor helpers
 *     "storeCheck": {                          // gate (d) readiness fields for the human taste gate
 *       "officialStore": "Shokz Official Store (Tokopedia)", // null when none exists
 *       "officialStoreUrl": "https://www.tokopedia.com/…",   // optional, must be on the /go allowlist
 *       "priceToValue": "…", "reputation": "…"
 *     },
 *     "routes": [{ "network": "tokopedia", "label": "Tokopedia", "url": "https://…", "rate": 0.05, "capIdr": 20000 }],
 *     "mentions": [{                           // positive receipts (gate a + b)
 *       "id": "x-1873…",                       // optional; derived from url+handle when absent
 *       "kind": "praise",                      // default "praise"
 *       "platform": "x",                       // x | reddit | tiktok | threads | youtube | kaskus
 *       "handle": "@larisenin", "text": "…", "url": "https://x.com/…",
 *       "postedAt": "2026-04-02T06:14:00+07:00",
 *       "account": { "ageDays": 1900, "followers": 610, "following": 540, "bio": "…", "topicDiversity": 0.8 }
 *     }],
 *     "counterScrape": {                       // MANDATORY regret/zonk counter-scrape (gate c)
 *       "queries": ["nyesel", "overrated", "rusak", "zonk", "kecewa"],
 *       "scrapedAt": "2026-12-22T03:10:00+07:00",
 *       "mentions": [ …same mention shape; kind is forced to "regret"… ]
 *     },
 *     "scrapedAt": "2026-12-22T03:00:00+07:00"
 *   }]
 * }
 * ```
 */
import { z } from "zod";
import { CATEGORY_SLUGS, SOURCE_PLATFORMS } from "@/domains/catalog/types";
import { AccountSchema, CounterScrapeSchema, RouteSchema, StoreCheckSchema, httpsUrl, isoDateTime } from "@/domains/taste-gate/staging";

export const TREG_FILE_VERSION = 1;
export const TREG_MAX_CANDIDATES = 500;
export const TREG_MAX_MENTIONS = 200;

export const TregRawMentionSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  kind: z.enum(["praise", "regret"]).default("praise"),
  platform: z.enum(SOURCE_PLATFORMS),
  handle: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(2000),
  url: httpsUrl,
  postedAt: isoDateTime,
  account: AccountSchema,
});

export const TregCounterScrapeSchema = CounterScrapeSchema.extend({
  mentions: z.array(TregRawMentionSchema).max(TREG_MAX_MENTIONS).default([]),
});

export const TregRawCandidateSchema = z.object({
  rawId: z.string().trim().min(1).max(100),
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().max(80).default(""),
  category: z.enum(CATEGORY_SLUGS),
  priceIdr: z.number().int().positive().max(100_000_000),
  image: z.string().trim().max(2048).optional(),
  summary: z.string().trim().max(400).optional(),
  suggestedVouch: z.string().trim().max(200).optional(),
  storeCheck: StoreCheckSchema,
  routes: z.array(RouteSchema).max(8).default([]),
  mentions: z.array(TregRawMentionSchema).min(1).max(TREG_MAX_MENTIONS),
  /** Optional in the schema so a missing scrape is ingested and *fails* gate (c) visibly, not silently dropped. */
  counterScrape: TregCounterScrapeSchema.optional(),
  scrapedAt: isoDateTime,
});

export const TregRawFileSchema = z.object({
  version: z.literal(TREG_FILE_VERSION),
  generatedAt: isoDateTime,
  source: z.enum(["treg_weekly", "yt_comment_demand"]).default("treg_weekly"),
  candidates: z.array(z.unknown()).max(TREG_MAX_CANDIDATES),
});

export type TregRawMention = z.output<typeof TregRawMentionSchema>;
export type TregRawCandidate = z.output<typeof TregRawCandidateSchema>;
export type TregRawFile = z.output<typeof TregRawFileSchema>;
