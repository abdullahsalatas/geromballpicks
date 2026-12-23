/**
 * Talent shoot-day intake (ARCHITECTURE §5.5): one normalized "drop" shape shared by the Telegram
 * webhook parser and the /admin/intake form, turned into a Talent Pick staging candidate.
 * Pure: no fs, no env, no clock reads.
 */
import { z } from "zod";
import { optimizeRoutes, type OptimizerResult } from "@/domains/affiliate/optimizer";
import { isAllowedDestination } from "@/domains/affiliate/redirect";
import { CATEGORY_SLUGS, TALENT_SLUGS, type AffiliateRoute, type Network, type TalentSlug } from "@/domains/catalog/types";
import { dedupeKey, httpsUrl, slugify, uniqueId, type SourceChannel, type StagingCandidate } from "@/domains/taste-gate/staging";

export const IntakeDropSchema = z.object({
  talent: z.enum(TALENT_SLUGS),
  product: z.string().trim().min(2, "Nama produk minimal 2 huruf").max(120),
  brand: z.string().trim().max(80).optional().transform((v) => v || undefined),
  category: z.enum(CATEGORY_SLUGS),
  priceIdr: z.number().int().min(1_000, "Harga minimal Rp1.000").max(100_000_000),
  episode: z.string().trim().max(120).optional().transform((v) => v || undefined),
  quote: z.string().trim().min(10, "Quote minimal 10 huruf").max(200),
  skipIf: z.string().trim().max(200).optional().transform((v) => v || undefined),
  storeUrl: httpsUrl.optional().or(z.literal("").transform(() => undefined)),
});
export type IntakeDrop = z.output<typeof IntakeDropSchema>;

/* ---------- Rupiah input (shared by the Telegram parser and the /admin/intake form) ---------- */
/** "749rb", "749k", "Rp 749.000", "749,000", "1,2jt", "1.5 juta", "2 jt" → IDR integer, else null. */
export function parseRupiah(input: string): number | null {
  const s = input.toLowerCase().replace(/rp\.?|idr/g, "").replace(/\s+/g, "").replace(/[,.-]+$/, "");
  const m = /^(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)(rb|ribu|k|jt|juta)?$/.exec(s);
  if (!m) return null;
  const [, num = "", unit] = m;
  let value: number;
  if (/^\d{1,3}(?:[.,]\d{3})+$/.test(num)) value = Number(num.replace(/[.,]/g, ""));
  else value = Number(num.replace(",", "."));
  if (!Number.isFinite(value)) return null;
  if (unit === "rb" || unit === "ribu" || unit === "k") value *= 1_000;
  else if (unit === "jt" || unit === "juta") value *= 1_000_000;
  const idr = Math.round(value);
  return idr >= 1_000 && idr <= 100_000_000 ? idr : null;
}

/* ---------- Store link → affiliate route ---------- */
interface HostRule {
  test: (host: string) => boolean;
  network: Network;
  label: string;
  rate: number;
  capIdr?: number;
}

/**
 * Starting assumptions for a pasted store link until the producer mints the real affiliate deeplink.
 * Rates follow ARCHITECTURE §5.6 defaults; the editor confirms them in /admin/queue.
 */
const HOST_RULES: HostRule[] = [
  { test: (h) => h === "shopee.co.id", network: "shopee_standard", label: "Shopee", rate: 0.05, capIdr: 10_000 },
  { test: (h) => h === "tokopedia.com" || h === "www.tokopedia.com", network: "tokopedia", label: "Tokopedia", rate: 0.05, capIdr: 20_000 },
  { test: (h) => h === "www.tiktok.com", network: "tiktok_shop", label: "TikTok Shop", rate: 0.08 },
  { test: (h) => h === "www.zalora.co.id", network: "involve_asia", label: "Zalora", rate: 0.06 },
  { test: (h) => h === "www.blibli.com", network: "involve_asia", label: "Blibli", rate: 0.04 },
  { test: (h) => h === "pitchboy.id", network: "pitch_boy", label: "Pitch Boy", rate: 0.45 },
];

/** Only allowlisted https hosts become routes; everything else is refused (no open redirect later). */
export function routeForStoreUrl(raw: string): AffiliateRoute | null {
  if (!isAllowedDestination(raw)) return null;
  const host = new URL(raw).hostname;
  const rule = HOST_RULES.find((r) => r.test(host));
  if (rule) return { network: rule.network, label: rule.label, url: raw, rate: rule.rate, capIdr: rule.capIdr, health: "healthy" };
  return { network: "direct_brand", label: host.replace(/^www\./, ""), url: raw, rate: 0.15, health: "healthy" };
}

export function previewRoutes(drop: Pick<IntakeDrop, "priceIdr" | "storeUrl">): OptimizerResult {
  const route = drop.storeUrl ? routeForStoreUrl(drop.storeUrl) : null;
  return optimizeRoutes(drop.priceIdr, route ? [route] : []);
}

/* ---------- Drop → staging candidate ---------- */
export interface BuildContext {
  channel: Extract<SourceChannel, "telegram_intake" | "admin_intake">;
  now: Date;
  talentName: string;
  takenIds: ReadonlySet<string>;
  telegramUpdateId?: number;
  submittedBy?: string;
}

export function buildTalentCandidate(drop: IntakeDrop, ctx: BuildContext): StagingCandidate {
  const nowIso = ctx.now.toISOString();
  const brand = drop.brand ?? "";
  const key = dedupeKey(brand, drop.product);
  const route = drop.storeUrl ? routeForStoreUrl(drop.storeUrl) : null;
  const checks = evaluateTalentPick({ talent: drop.talent, suggestedVouch: drop.quote, episode: drop.episode, skipIf: drop.skipIf, routes: route ? [route] : [] });
  const via = ctx.channel === "telegram_intake" ? "Telegram" : "form intake";
  return {
    id: uniqueId(`talent-${slugify(drop.talent)}-${key}`, ctx.takenIds),
    name: drop.product,
    brand,
    category: drop.category,
    priceIdr: drop.priceIdr,
    image: "",
    origin: "talent",
    talent: drop.talent,
    // A talent vouch IS the human signal, so every drop lands ready for review. Missing provenance,
    // link or caveat stays visible as failed readiness checks, and Approve then needs an editor note.
    status: "ready_for_review",
    sourceChannel: ctx.channel,
    summary: `Talent Pick ${ctx.talentName} via ${via}${drop.episode ? `, dari ${drop.episode}` : ""}.`,
    suggestedVouch: drop.quote,
    skipIf: drop.skipIf,
    episode: drop.episode,
    storeCheck: {
      officialStore: route ? route.label : null,
      officialStoreUrl: route ? route.url : undefined,
      priceToValue: "",
      reputation: "",
    },
    routes: route ? [route] : [],
    mentions: [],
    scrapedAt: nowIso,
    ingest: {
      dedupeKey: key,
      firstSeenAt: nowIso,
      lastSeenAt: nowIso,
      runs: 1,
      telegramUpdateId: ctx.telegramUpdateId,
      submittedBy: ctx.submittedBy,
      gates: Object.fromEntries(checks.gates.map((g) => [g.key, g.pass])),
    },
  };
}

/** Same talent + same product already waiting in the queue? (Telegram retries, double taps.) */
export function findDuplicateTalentPick(
  items: readonly StagingCandidate[],
  drop: Pick<IntakeDrop, "talent" | "product" | "brand">,
  telegramUpdateId?: number,
): StagingCandidate | undefined {
  if (telegramUpdateId !== undefined) {
    const byUpdate = items.find((i) => i.ingest?.telegramUpdateId === telegramUpdateId);
    if (byUpdate) return byUpdate;
  }
  const key = dedupeKey(drop.brand ?? "", drop.product);
  const bare = slugify(drop.product);
  return items.find((i) => i.origin === "talent" && i.talent === drop.talent && (i.ingest?.dedupeKey === key || dedupeKey(i.brand, i.name) === key || slugify(i.name) === bare));
}

/* ---------- Talent Pick readiness (the talent-side counterpart of the 4 Treg gates) ---------- */
export interface TalentCheck {
  key: "vouch" | "provenance" | "route" | "skipIf";
  label: string;
  pass: boolean;
  detail: string;
}

export function evaluateTalentPick(c: {
  talent?: TalentSlug;
  suggestedVouch: string;
  episode?: string;
  skipIf?: string;
  routes: readonly Pick<AffiliateRoute, "url" | "label">[];
}): { gates: TalentCheck[]; verdict: "siap" | "tahan"; missing: string[] } {
  const allowlisted = c.routes.filter((r) => isAllowedDestination(r.url));
  const gates: TalentCheck[] = [
    {
      key: "vouch",
      label: "Vouch talent",
      pass: Boolean(c.talent) && c.suggestedVouch.trim().length >= 10,
      detail: c.suggestedVouch.trim().length >= 10 ? `“${c.suggestedVouch.trim()}”` : "Quote 1 kalimat belum ada",
    },
    {
      key: "provenance",
      label: "Provenance episode / clip",
      pass: Boolean(c.episode?.trim()),
      detail: c.episode?.trim() ? c.episode.trim() : "Belum ada episode atau clip",
    },
    {
      key: "route",
      label: "Link toko di allowlist",
      pass: allowlisted.length > 0,
      detail: allowlisted.length ? allowlisted.map((r) => r.label).join(", ") : "Belum ada link toko resmi",
    },
    {
      key: "skipIf",
      label: "Caveat Skip kalau",
      pass: (c.skipIf?.trim().length ?? 0) >= 8,
      detail: c.skipIf?.trim() ? `Skip kalau: ${c.skipIf.trim()}` : "Belum ada caveat",
    },
  ];
  const missing = gates.filter((g) => !g.pass).map((g) => g.label);
  return { gates, verdict: missing.length === 0 ? "siap" : "tahan", missing };
}
