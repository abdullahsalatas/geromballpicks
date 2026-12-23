/**
 * Builds the floating testimony carousel for a product: the talent's own words first (with
 * episode provenance), then verbatim netizen quotes with their source links. Pure and
 * client-safe; consumes only the display model.
 */
import { formatDateId, formatTimestamp } from "@/lib/utils";
import type { SourcePlatform } from "./types";
import type { ProductView } from "./view";

export const PLATFORM_LABEL: Record<SourcePlatform, string> = {
  x: "X",
  reddit: "Reddit",
  tiktok: "TikTok",
  threads: "Threads",
  youtube: "YouTube",
  kaskus: "Kaskus",
};

export interface Testimony {
  id: string;
  quote: string;
  author: string;
  /** Talent portrait; netizen quotes get a monogram instead. */
  avatar?: string;
  context: string;
  link?: { href: string; label: string; external: boolean };
}

export function buildTestimonies(p: ProductView): Testimony[] {
  const out: Testimony[] = [];

  if (p.talentNote && p.originTalent) {
    const t = p.originTalent;
    const ep = p.episode;
    out.push({
      id: `talent-${t.slug}`,
      quote: p.talentNote,
      author: t.name,
      avatar: t.portrait,
      context: ep
        ? `Dipakai di ${ep.title}${ep.timestampSec !== undefined ? `, menit ${formatTimestamp(ep.timestampSec)}` : ""}`
        : `Dari locker ${t.shortName}`,
      link: ep
        ? { href: `/ep/${ep.slug}`, label: "Lihat episodenya", external: false }
        : { href: `/talent/${t.slug}`, label: "Buka locker", external: false },
    });
  }

  for (const q of p.quotes) {
    out.push({
      id: `quote-${q.platform}-${q.handle}-${q.date}`,
      quote: q.text,
      author: q.handle,
      context: `di ${PLATFORM_LABEL[q.platform]}, ${formatDateId(q.date)}`,
      link: { href: q.url, label: "Buka sumber", external: true },
    });
  }

  // Never render an empty card: fall back to the editorial vouch.
  if (out.length === 0) {
    out.push({ id: "editorial", quote: p.vouch, author: "Tim GEROMBALL Picks", context: "Kenapa masuk daftar" });
  }
  return out;
}
