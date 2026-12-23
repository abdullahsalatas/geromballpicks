/**
 * Privacy-safe attribution & bot filtering (ARCHITECTURE.md §5 Loop 1).
 * Pure helpers: callers pass the salt / headers in, so this stays unit-testable.
 */
import { z } from "zod";

const token = z
  .string()
  .trim()
  .toLowerCase()
  .max(64)
  .regex(/^[a-z0-9][a-z0-9_-]*$/);

export const attributionSchema = z.object({
  /** Talent or surface that drove the click (e.g. "ole-alatas", "home", "search"). */
  ref: token.optional().catch(undefined),
  /** Video/clip/episode source (e.g. YouTube id or "pojok-debat-412"). */
  src: token.optional().catch(undefined),
  /** Category slug. */
  cat: token.optional().catch(undefined),
  /** Clipper id (GEROMBALL Rewards sub-affiliate). */
  clip: token.optional().catch(undefined),
});

export type AttributionParams = z.infer<typeof attributionSchema>;

/** Parse untrusted query params; invalid values are dropped, never echoed. */
export function parseAttribution(params: URLSearchParams): AttributionParams {
  return attributionSchema.parse({
    ref: params.get("ref") ?? undefined,
    src: params.get("src") ?? undefined,
    cat: params.get("cat") ?? undefined,
    clip: params.get("clip") ?? undefined,
  });
}

const BOT_UA =
  /bot|crawl|spider|slurp|facebookexternalhit|embedly|quora link preview|whatsapp|telegrambot|discordbot|preview|headless|phantomjs|puppeteer|playwright|lighthouse|curl|wget|python-requests|httpclient|go-http-client|axios|node-fetch|okhttp/i;

/** Heuristic bot flag. Bots still get redirected; they are just excluded from CTR/EPC and ranking. */
export function isLikelyBot(userAgent: string | null | undefined, headers?: { get(name: string): string | null }): boolean {
  if (!userAgent || userAgent.length < 12) return true;
  if (BOT_UA.test(userAgent)) return true;
  if (headers && !headers.get("accept-language")) return true;
  return false;
}

/** Day bucket in Asia/Jakarta (UTC+7) so the daily salt rotates at local midnight. */
export function jakartaDay(now = new Date()): string {
  return new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

/**
 * Daily-rotating session hash input: SHA256(daily_salt + ip_prefix + user_agent).
 * Returns the string to hash; the caller hashes with node:crypto (keeps this module isomorphic).
 */
export function sessionHashInput(salt: string, ipPrefix: string, userAgent: string, now = new Date()): string {
  return `${salt}|${jakartaDay(now)}|${ipPrefix}|${userAgent.slice(0, 256)}`;
}

/** Referer host only (never the full URL), for channel attribution. */
export function refererHost(referer: string | null): string | undefined {
  if (!referer) return undefined;
  try {
    return new URL(referer).hostname.slice(0, 120);
  } catch {
    return undefined;
  }
}

/** Traffic from TikTok / clipper links prefers TikTok Shop routes (7-day cart window). */
export function prefersTikTok(attr: AttributionParams, referer?: string): boolean {
  return Boolean(attr.clip) || (referer?.includes("tiktok.com") ?? false);
}
