import "server-only";
import { queueCandidates, type StagingCandidate } from "@/data/queue-candidates";
import { optimizeRoutes } from "@/domains/affiliate/optimizer";
import { isAllowedDestination } from "@/domains/affiliate/redirect";
import { getAllProducts, getRankedCatalog, getTalent } from "@/domains/catalog/repository";
import type { CategorySlug, TalentSlug } from "@/domains/catalog/types";
import { evaluateCandidate, MAX_REGRET_RATIO, type CandidateEvaluation } from "@/domains/ingestion/authenticity";
import { evaluateTalentPick } from "@/domains/intake/drop";
import { store, type QueueDecision } from "@/lib/store";
import { categoryMix, suggestDisplacement, type CategoryMix } from "./queue";
import { stagingStore } from "./store";

export interface QueueRouteRow {
  label: string;
  network: string;
  formula: string;
  payoutIdr: number;
  yieldPct: number;
  primary: boolean;
  fallback: boolean;
  capped: boolean;
  allowlisted: boolean;
}

export interface QueueItemView {
  id: string;
  name: string;
  brand: string;
  category: CategorySlug;
  priceIdr: number;
  image: string;
  sourceChannel: StagingCandidate["sourceChannel"];
  origin: StagingCandidate["origin"];
  talent: { slug: TalentSlug; name: string } | null;
  episode: string | null;
  skipIf: string | null;
  /** true = from the staging store (Supabase or .data/queue-candidates.json), false = seed sample. */
  live: boolean;
  /** ISO time the item last entered or was refreshed in the queue. */
  receivedAt: string;
  summary: string;
  suggestedVouch: string;
  storeCheck: StagingCandidate["storeCheck"];
  verdict: CandidateEvaluation["verdict"];
  /** Treg items: the 4 anti-over-dumping gates. Talent Picks: the 4 talent readiness checks. */
  gates: { key: string; label: string; pass: boolean; detail: string }[];
  gatesPassed: number;
  praise: { handle: string; platform: string; text: string; url: string; postedAt: string; substance: number }[];
  regret: { handle: string; platform: string; text: string; url: string; postedAt: string }[];
  quarantined: { handle: string; platform: string; text: string; reasons: string[] }[];
  regretRatio: number;
  regretExceeded: boolean;
  routes: QueueRouteRow[];
  capTraps: string[];
  mix: CategoryMix;
  displaceOptions: { slug: string; name: string; rank: number; origin: "talent" | "netizen" }[];
  suggestedDisplace: string | null;
  decision: QueueDecision | null;
}

/** Seeds + live file, live first (newest first). Live ids never collide with seeds (ingest dedupes). */
async function allCandidates(): Promise<{ candidate: StagingCandidate; live: boolean }[]> {
  const live = await stagingStore().list();
  const seedIds = new Set(queueCandidates.map((c) => c.id));
  const liveRows = live
    .filter((c) => !seedIds.has(c.id))
    .sort((a, b) => (b.ingest?.lastSeenAt ?? b.scrapedAt).localeCompare(a.ingest?.lastSeenAt ?? a.scrapedAt))
    .map((candidate) => ({ candidate, live: true }));
  return [...liveRows, ...queueCandidates.map((candidate) => ({ candidate, live: false }))];
}

type GateRow = QueueItemView["gates"][number];

function gatesFor(c: StagingCandidate): { gates: GateRow[]; verdict: CandidateEvaluation["verdict"]; ev: CandidateEvaluation | null } {
  if (c.origin === "talent") {
    const t = evaluateTalentPick({ talent: c.talent, suggestedVouch: c.suggestedVouch, episode: c.episode, skipIf: c.skipIf, routes: c.routes });
    return { gates: t.gates.map(({ key, label, pass, detail }) => ({ key, label, pass, detail })), verdict: t.verdict, ev: null };
  }
  const ev = evaluateCandidate(
    { id: c.id, category: c.category, mentions: c.mentions, storeCheck: c.storeCheck, counterScrape: c.counterScrape },
    undefined,
    isAllowedDestination,
  );
  return {
    gates: [
      { key: "triangulation", ...ev.gates.triangulation },
      { key: "timeSpread", ...ev.gates.timeSpread },
      { key: "regret", ...ev.gates.regret },
      { key: "tasteGate", ...ev.gates.tasteGate },
    ],
    verdict: ev.verdict,
    ev,
  };
}

export async function getQueue(): Promise<QueueItemView[]> {
  const [decisions, ranked, rows] = await Promise.all([store().listDecisions(), getRankedCatalog(), allCandidates()]);
  const latest = new Map<string, QueueDecision>();
  for (const d of decisions) latest.set(d.candidateId, d);
  const products = await getAllProducts();

  return rows.map(({ candidate: c, live }) => {
    const { gates, verdict, ev } = gatesFor(c);
    const opt = optimizeRoutes(c.priceIdr, c.routes);
    const rankedCat = ranked[c.category];
    const suggestion = suggestDisplacement(rankedCat.map((e) => e.product), c.origin);
    const talent = c.talent ? getTalent(c.talent) : undefined;
    return {
      id: c.id,
      name: c.name,
      brand: c.brand,
      category: c.category,
      priceIdr: c.priceIdr,
      image: c.image,
      sourceChannel: c.sourceChannel,
      origin: c.origin,
      talent: talent ? { slug: talent.slug, name: talent.name } : null,
      episode: c.episode ?? null,
      skipIf: c.skipIf ?? null,
      live,
      receivedAt: c.ingest?.lastSeenAt ?? c.scrapedAt,
      summary: c.summary,
      suggestedVouch: c.suggestedVouch,
      storeCheck: c.storeCheck,
      verdict,
      gates,
      gatesPassed: gates.filter((g) => g.pass).length,
      praise: (ev?.organicPraise ?? []).map((a) => ({
        handle: a.mention.handle,
        platform: a.mention.platform,
        text: a.mention.text,
        url: a.mention.url,
        postedAt: a.mention.postedAt,
        substance: a.substance,
      })),
      regret: (ev?.regret ?? []).map((a) => ({ handle: a.mention.handle, platform: a.mention.platform, text: a.mention.text, url: a.mention.url, postedAt: a.mention.postedAt })),
      quarantined: (ev?.quarantined ?? []).map((a) => ({ handle: a.mention.handle, platform: a.mention.platform, text: a.mention.text, reasons: a.reasons })),
      regretRatio: ev?.regretRatio ?? 0,
      regretExceeded: (ev?.regretRatio ?? 0) > MAX_REGRET_RATIO,
      routes: opt.quotes.map((qt) => ({
        label: qt.route.label,
        network: qt.route.network,
        formula: qt.formula,
        payoutIdr: qt.payoutIdr,
        yieldPct: Math.round(qt.yieldRate * 1000) / 10,
        primary: qt === opt.primary,
        fallback: qt === opt.fallback,
        capped: qt.capped,
        allowlisted: isAllowedDestination(qt.route.url),
      })),
      capTraps: opt.capTraps.map((t) => t.message),
      mix: categoryMix(c.category, products),
      displaceOptions: rankedCat
        .map((e) => ({ slug: e.product.slug, name: e.product.name, rank: e.rank, origin: e.product.origin.kind }))
        .reverse(),
      suggestedDisplace: suggestion?.slug ?? null,
      decision: latest.get(c.id) ?? null,
    };
  });
}

export async function getCandidate(id: string): Promise<StagingCandidate | undefined> {
  return (await allCandidates()).find((r) => r.candidate.id === id)?.candidate;
}
