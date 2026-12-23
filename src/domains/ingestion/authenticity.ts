/**
 * Anti-Buzzer & Paid-UGC Authenticity Gate (ARCHITECTURE.md §5.4) + the 4 anti-over-dumping gates
 * (§9.2). Scrapers are radar-only: this module only decides what an editor gets to see in
 * /admin/queue and with which warnings. Nothing here publishes.
 */
import type { CategorySlug, SourcePlatform } from "@/domains/catalog/types";

export interface ScrapedAccount {
  ageDays: number;
  followers: number;
  following: number;
  bio: string;
  /** 0–1: share of recent posts NOT about products (football, work, daily life). */
  topicDiversity: number;
}

export interface ScrapedMention {
  id: string;
  kind: "praise" | "regret";
  platform: SourcePlatform;
  handle: string;
  text: string;
  url: string;
  /** ISO datetime. */
  postedAt: string;
  account: ScrapedAccount;
}

export type MentionStatus = "verified_organic" | "quarantined" | "rejected";

export interface MentionAssessment {
  mention: ScrapedMention;
  status: MentionStatus;
  reasons: string[];
  credibility: number;
  substance: number;
}

/* ---------- Stage 1: deterministic hard rejects ---------- */
const SHORTLINK = /\b(s\.shopee\.co\.id|shope\.ee|shopee\.co\.id\/[a-z0-9]{6,}|tokopedia\.link|tk\.tokopedia|vt\.tiktok\.com|vm\.tiktok\.com|invol\.co|bit\.ly|linktr\.ee|lynk\.id|s\.id\/)/i;
const BUZZER_PHRASES = [
  "cek keranjang kuning",
  "keranjang kuning",
  "link di bio",
  "spill link",
  "pakai kode aku",
  "pake kode aku",
  "checkout lewat link",
  "racun shopee",
  "kode promo",
  "klik link",
  "diskon pakai kode",
  "langsung co",
];
const PROMO_SPAM = /\b(utm_[a-z]+=|kode\s*:\s*[A-Z0-9]{4,}|voucher\s+[A-Z0-9]{4,})/i;

export function hardRejectReason(text: string): string | null {
  if (SHORTLINK.test(text)) return "Shortlink afiliasi";
  const lower = text.toLowerCase();
  const phrase = BUZZER_PHRASES.find((p) => lower.includes(p));
  if (phrase) return `Frasa buzzer: "${phrase}"`;
  if (PROMO_SPAM.test(text)) return "Kode promo / UTM";
  return null;
}

/* ---------- Stage 2: template clusters & bursts ---------- */
function trigrams(s: string): Set<string> {
  const clean = ` ${s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim()} `;
  const out = new Set<string>();
  for (let i = 0; i < clean.length - 2; i++) out.add(clean.slice(i, i + 3));
  return out;
}

export function trigramSimilarity(a: string, b: string): number {
  const A = trigrams(a);
  const B = trigrams(b);
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

export const TEMPLATE_SIMILARITY = 0.78;

/** Groups of mention ids (≥2 distinct handles) that copy the same template. */
export function findTemplateClusters(mentions: readonly ScrapedMention[], threshold = TEMPLATE_SIMILARITY): string[][] {
  const parent = new Map(mentions.map((m) => [m.id, m.id]));
  const find = (x: string): string => {
    const p = parent.get(x) ?? x;
    if (p === x) return x;
    const root = find(p);
    parent.set(x, root);
    return root;
  };
  for (let i = 0; i < mentions.length; i++) {
    for (let j = i + 1; j < mentions.length; j++) {
      const a = mentions[i]!;
      const b = mentions[j]!;
      if (a.handle !== b.handle && trigramSimilarity(a.text, b.text) >= threshold) parent.set(find(a.id), find(b.id));
    }
  }
  const groups = new Map<string, string[]>();
  for (const m of mentions) {
    const r = find(m.id);
    groups.set(r, [...(groups.get(r) ?? []), m.id]);
  }
  return [...groups.values()].filter((g) => g.length >= 2);
}

/** Ids inside any 10-minute window holding ≥4 mentions from low-credibility / young accounts. */
export function detectBursts(mentions: readonly ScrapedMention[], windowMin = 10, threshold = 4): Set<string> {
  const weak = mentions
    .filter((m) => credibilityScore(m.account) < 50)
    .sort((a, b) => Date.parse(a.postedAt) - Date.parse(b.postedAt));
  const flagged = new Set<string>();
  let start = 0;
  for (let end = 0; end < weak.length; end++) {
    while (Date.parse(weak[end]!.postedAt) - Date.parse(weak[start]!.postedAt) > windowMin * 60_000) start++;
    if (end - start + 1 >= threshold) for (let k = start; k <= end; k++) flagged.add(weak[k]!.id);
  }
  return flagged;
}

/* ---------- Stage 3: account credibility (0–100) ---------- */
const FARM_BIO = /racun|spill|affiliate|afiliasi|endorse|open pp|paid promote|reseller|link di bio|cuan/i;

export function credibilityScore(a: ScrapedAccount): number {
  let s = 50;
  s += Math.min(25, (a.ageDays / 365) * 10); // older accounts earn trust slowly
  if (a.ageDays < 90) s -= 25;
  const ratio = a.followers / Math.max(1, a.following);
  if (a.following > 1500 && ratio < 0.2) s -= 15; // follow-farm pattern
  if (FARM_BIO.test(a.bio)) s -= 30;
  s += (a.topicDiversity - 0.5) * 40; // organic users talk about life, not just products
  return Math.round(Math.max(0, Math.min(100, s)));
}

/* ---------- Stage 4: testimonial substance (0–100) ---------- */
export type SubstanceScorer = (text: string) => number;

const DURATION = /\b(\d+([,.]\d+)?\s*(hari|minggu|bulan|tahun|thn|bln|km|x\b|kali))|\b(udah|sudah)\s+(lama|setahun|sebulan|bertahun)/i;
const TRADEOFF = /\b(minus(nya)?|kurang(nya)?|tapi|cuma|sayangnya|hati-hati|jangan|hindari|agak|kekurangan)\b/i;
const CONTEXT = /\b(krl|kantor|kos|motor|futsal|gym|kuliah|studio|jakarta|bandung|surabaya|medan|mudik|kafe|flight|ojol|rumah|latihan)\b/i;
const COMPARISON = /\b(dibanding|daripada|vs|beda sama|pindah dari|ganti dari|sebelumnya)\b/i;
const HYPE = /\b(bagus banget|wajib punya|wajib beli|recommended banget|best banget|mantul|auto beli|gak nyesel sama sekali|the best)\b/i;

/** Heuristic stand-in for the LLM substance classifier; same 0–100 contract. */
export const heuristicSubstance: SubstanceScorer = (text) => {
  let s = 35;
  if (DURATION.test(text)) s += 22;
  if (TRADEOFF.test(text)) s += 18;
  if (CONTEXT.test(text)) s += 12;
  if (COMPARISON.test(text)) s += 10;
  if (HYPE.test(text)) s -= 25;
  if (text.length < 40) s -= 15;
  if ((text.match(/[A-Z]{4,}/g) ?? []).length > 2) s -= 10; // brochure shouting
  return Math.max(0, Math.min(100, s));
};

export const SUBSTANCE_MIN = 65;
export const CREDIBILITY_MIN = 40;

export function assessMentions(mentions: readonly ScrapedMention[], scorer: SubstanceScorer = heuristicSubstance): MentionAssessment[] {
  const clusterIds = new Set(findTemplateClusters(mentions).flat());
  const burstIds = detectBursts(mentions);
  return mentions.map((m) => {
    const reasons: string[] = [];
    const hard = hardRejectReason(m.text);
    if (hard) reasons.push(hard);
    if (clusterIds.has(m.id)) reasons.push("Template copy-paste lintas akun");
    if (burstIds.has(m.id)) reasons.push("Lonjakan dalam 10 menit");
    const credibility = credibilityScore(m.account);
    const substance = scorer(m.text);
    if (credibility < CREDIBILITY_MIN) reasons.push("Kredibilitas akun rendah");
    const status: MentionStatus = reasons.length > 0 ? "quarantined" : substance < SUBSTANCE_MIN && m.kind === "praise" ? "rejected" : "verified_organic";
    if (status === "rejected") reasons.push("Isi testimoni terlalu generik");
    return { mention: m, status, reasons, credibility, substance };
  });
}

/* ---------- The 4 anti-over-dumping gates (§9.2) ---------- */
export interface StoreCheck {
  /** Official Indonesian store name (Shopee Mall / Tokopedia Official / brand store), null if none. */
  officialStore: string | null;
  /** Optional link to that store; must sit on the /go allowlist to count. */
  officialStoreUrl?: string;
  priceToValue: string;
  reputation: string;
}

/** Proof that the mandatory regret/zonk counter-scrape actually ran for this entity. */
export interface CounterScrape {
  queries: string[];
  /** ISO datetime of the counter-scrape run. */
  scrapedAt: string;
}

export interface CandidateInput {
  id: string;
  category: CategorySlug;
  mentions: ScrapedMention[];
  storeCheck: StoreCheck;
  /** Missing = counter-scrape never ran → gate (c) fails closed. */
  counterScrape?: CounterScrape;
}

export interface GateResult {
  pass: boolean;
  label: string;
  detail: string;
}

export const GATE_KEYS = ["triangulation", "timeSpread", "regret", "tasteGate"] as const;
export type GateKey = (typeof GATE_KEYS)[number];

export type Verdict = "siap" | "tahan" | "karantina";

export interface CandidateEvaluation {
  assessments: MentionAssessment[];
  organicPraise: MentionAssessment[];
  regret: MentionAssessment[];
  quarantined: MentionAssessment[];
  buzzerCluster: boolean;
  graduated: boolean;
  gates: Record<GateKey, GateResult>;
  verdict: Verdict;
  regretRatio: number;
  /** Regret ratio above MAX_REGRET_RATIO: shown as a red flag beside the praise. */
  regretRedFlag: boolean;
  /** Independent non-TikTok platforms carrying organic praise. */
  independentSurfaces: SourcePlatform[];
  /** Largest share of praise inside any 48h window (raw, incl. quarantined). */
  peak48hShare: number;
  spreadDays: number;
}

export const MIN_SURFACES = 2;
export const MIN_SPREAD_DAYS = 30;
export const MAX_48H_SHARE = 0.45;
export const MAX_REGRET_RATIO = 0.35;
export const MIN_ORGANIC_ACCOUNTS = 3;
/** The counter-scrape must at least cover these terms (ARCHITECTURE §9.2 gate 3). */
export const REQUIRED_REGRET_TERMS = ["nyesel", "overrated", "rusak", "zonk"] as const;
export const DEFAULT_REGRET_QUERIES = [...REQUIRED_REGRET_TERMS, "nyesel beli", "kecewa", "gak worth"] as const;

const H48 = 48 * 3600_000;

export const normalizeHandle = (h: string) => h.trim().toLowerCase().replace(/^(@|u\/)+/, "");

/** Largest number of timestamps inside any sliding 48h window. */
function peakWindow(sortedTimes: readonly number[]): number {
  let max = 0;
  for (let i = 0, j = 0; j < sortedTimes.length; j++) {
    while (sortedTimes[j]! - sortedTimes[i]! > H48) i++;
    max = Math.max(max, j - i + 1);
  }
  return max;
}

/**
 * Gate (a): a platform counts as an independent surface only if it is not TikTok and at least one
 * of its organic praise handles does not also appear on another platform (one person cross-posting
 * is one voice, not two). TikTok mentions may support a candidate but never satisfy the gate.
 */
export function independentSurfaces(praise: readonly MentionAssessment[]): SourcePlatform[] {
  const handles = new Map<SourcePlatform, Set<string>>();
  for (const a of praise) {
    const set = handles.get(a.mention.platform) ?? new Set<string>();
    set.add(normalizeHandle(a.mention.handle));
    handles.set(a.mention.platform, set);
  }
  const out: SourcePlatform[] = [];
  for (const [platform, own] of handles) {
    if (platform === "tiktok") continue;
    const elsewhere = new Set<string>();
    for (const [p, hs] of handles) if (p !== platform) hs.forEach((h) => elsewhere.add(h));
    if ([...own].some((h) => !elsewhere.has(h))) out.push(platform);
  }
  return out.sort();
}

export function missingRegretTerms(scrape: CounterScrape | undefined): string[] {
  if (!scrape) return [...REQUIRED_REGRET_TERMS];
  const q = scrape.queries.map((x) => x.toLowerCase());
  return REQUIRED_REGRET_TERMS.filter((t) => !q.some((x) => x.includes(t)));
}

export function evaluateCandidate(
  c: CandidateInput,
  scorer: SubstanceScorer = heuristicSubstance,
  isAllowedStoreUrl: (url: string) => boolean = () => true,
): CandidateEvaluation {
  const assessments = assessMentions(c.mentions, scorer);
  const organic = assessments.filter((a) => a.status === "verified_organic");
  const organicPraise = organic.filter((a) => a.mention.kind === "praise");
  const regret = organic.filter((a) => a.mention.kind === "regret");
  const quarantined = assessments.filter((a) => a.status === "quarantined");
  const buzzerCluster = quarantined.some((a) => a.reasons.some((r) => r.startsWith("Template") || r.startsWith("Lonjakan")));

  // Gate (a): ≥2 independent non-TikTok surfaces
  const allSurfaces = [...new Set(organicPraise.map((a) => a.mention.platform))];
  const surfaces = independentSurfaces(organicPraise);
  const tiktokOnly = allSurfaces.length > 0 && allSurfaces.every((s) => s === "tiktok");
  const triangulation: GateResult = {
    pass: surfaces.length >= MIN_SURFACES,
    label: "Triangulasi lintas platform",
    detail:
      allSurfaces.length === 0
        ? "Belum ada sumber organik"
        : tiktokOnly
          ? "TikTok saja, butuh minimal 2 platform lain"
          : `${surfaces.length} platform independen${surfaces.length ? `: ${surfaces.join(", ")}` : ""} (min ${MIN_SURFACES}, TikTok tidak dihitung)`,
  };

  // Gate (b): ≥30 day spread, no 48h window with >45% of praise (organic AND raw incl. quarantined)
  const times = organicPraise.map((a) => Date.parse(a.mention.postedAt)).sort((x, y) => x - y);
  const spreadDays = times.length >= 2 ? (times[times.length - 1]! - times[0]!) / 86_400_000 : 0;
  const rawTimes = assessments
    .filter((a) => a.mention.kind === "praise")
    .map((a) => Date.parse(a.mention.postedAt))
    .sort((x, y) => x - y);
  const share = times.length ? peakWindow(times) / times.length : 0;
  const rawShare = rawTimes.length ? peakWindow(rawTimes) / rawTimes.length : 0;
  const peak48hShare = Math.max(share, rawShare);
  const timeSpread: GateResult = {
    pass: spreadDays >= MIN_SPREAD_DAYS && peak48hShare <= MAX_48H_SHARE,
    label: "Sebaran waktu ≥30 hari",
    detail: `${Math.round(spreadDays)} hari, puncak 48 jam ${Math.round(peak48hShare * 100)}% (maks ${Math.round(MAX_48H_SHARE * 100)}%)`,
  };

  // Gate (c): mandatory regret/zonk counter-scrape + ratio
  const regretRatio = regret.length / Math.max(1, regret.length + organicPraise.length);
  const regretRedFlag = regretRatio > MAX_REGRET_RATIO;
  const missingTerms = missingRegretTerms(c.counterScrape);
  const regretGate: GateResult = {
    pass: missingTerms.length === 0 && !regretRedFlag,
    label: "Cek nyesel / zonk",
    detail: !c.counterScrape
      ? "Counter-scrape nyesel/zonk belum dijalankan"
      : missingTerms.length > 0
        ? `Counter-scrape belum cek: ${missingTerms.join(", ")}`
        : regret.length === 0
          ? "Counter-scrape jalan, belum ada keluhan organik"
          : `${regret.length} keluhan organik (${Math.round(regretRatio * 100)}%, batas ${Math.round(MAX_REGRET_RATIO * 100)}%)`,
  };

  // Gate (d): readiness for the human taste gate. Automated pre-checks only; the editor signs off on Approve.
  const sc = c.storeCheck;
  const missing: string[] = [];
  if (!sc.officialStore?.trim()) missing.push("toko resmi");
  if (sc.officialStoreUrl && !isAllowedStoreUrl(sc.officialStoreUrl)) missing.push("URL toko di allowlist");
  if (sc.priceToValue.trim().length < 8) missing.push("catatan harga vs nilai");
  if (sc.reputation.trim().length < 8) missing.push("cek reputasi");
  const tasteGate: GateResult = {
    pass: missing.length === 0,
    label: "Siap taste gate editor",
    detail: missing.length === 0 ? `Toko resmi: ${sc.officialStore}` : `Belum lengkap: ${missing.join(", ")}`,
  };

  const independentAccounts = new Set(organicPraise.filter((a) => a.substance >= SUBSTANCE_MIN).map((a) => normalizeHandle(a.mention.handle))).size;
  const graduated = independentAccounts >= MIN_ORGANIC_ACCOUNTS && !buzzerCluster;
  const allGates = triangulation.pass && timeSpread.pass && regretGate.pass && tasteGate.pass;
  const verdict: Verdict = buzzerCluster || (!graduated && quarantined.length > organicPraise.length) ? "karantina" : graduated && allGates ? "siap" : "tahan";

  return {
    assessments,
    organicPraise,
    regret,
    quarantined,
    buzzerCluster,
    graduated,
    gates: { triangulation, timeSpread, regret: regretGate, tasteGate },
    verdict,
    regretRatio,
    regretRedFlag,
    independentSurfaces: surfaces,
    peak48hShare,
    spreadDays,
  };
}

/** Queue status persisted on staging candidates. */
export type StagingStatus = "ready_for_review" | "on_hold" | "quarantined";
export const verdictToStatus = (v: Verdict): StagingStatus => (v === "siap" ? "ready_for_review" : v === "tahan" ? "on_hold" : "quarantined");
