/**
 * Editorial taste-gate rules: category hard cap, origin mix band, displacement (ARCHITECTURE §9.1).
 * Pure functions over plain data.
 */
import type { CategorySlug, Product } from "@/domains/catalog/types";
import type { QueueAction } from "@/lib/store/types";

export const CATEGORY_MIN = 8;
export const CATEGORY_MAX = 12;
export const TALENT_SHARE_MIN = 0.6;
export const TALENT_SHARE_MAX = 0.7;

export interface CategoryMix {
  category: CategorySlug;
  total: number;
  talent: number;
  netizen: number;
  talentShare: number;
  netizenShare: number;
  withinBand: boolean;
  atCap: boolean;
}

export function categoryMix(category: CategorySlug, items: readonly Pick<Product, "category" | "origin">[]): CategoryMix {
  const inCat = items.filter((p) => p.category === category);
  const talent = inCat.filter((p) => p.origin.kind === "talent").length;
  const total = inCat.length;
  const talentShare = total ? talent / total : 0;
  return {
    category,
    total,
    talent,
    netizen: total - talent,
    talentShare,
    netizenShare: total ? 1 - talentShare : 0,
    withinBand: talentShare >= TALENT_SHARE_MIN - 1e-9 && talentShare <= TALENT_SHARE_MAX + 1e-9,
    atCap: total >= CATEGORY_MAX,
  };
}

/** Projected mix if a candidate of `origin` is added (and optionally one product displaced). */
export function projectMix(
  current: CategoryMix,
  origin: "talent" | "netizen",
  displaced?: Pick<Product, "origin"> | null,
): CategoryMix {
  let talent = current.talent + (origin === "talent" ? 1 : 0);
  let total = current.total + 1;
  if (displaced) {
    total -= 1;
    if (displaced.origin.kind === "talent") talent -= 1;
  }
  const talentShare = total ? talent / total : 0;
  return {
    ...current,
    total,
    talent,
    netizen: total - talent,
    talentShare,
    netizenShare: total ? 1 - talentShare : 0,
    withinBand: talentShare >= TALENT_SHARE_MIN - 1e-9 && talentShare <= TALENT_SHARE_MAX + 1e-9,
    atCap: total >= CATEGORY_MAX,
  };
}

export interface DecisionCheck {
  allowed: boolean;
  /** Blocking reason (Indonesian, editor-facing). */
  reason?: string;
  warnings: string[];
  projected?: CategoryMix;
}

export interface DecisionInput {
  action: QueueAction;
  origin: "talent" | "netizen";
  mix: CategoryMix;
  displaced?: Pick<Product, "origin" | "category"> | null;
  /** Gate outcome from authenticity.evaluateCandidate. */
  verdict: "siap" | "tahan" | "karantina";
  regretRatioExceeded: boolean;
  note?: string;
}

export function evaluateDecision(d: DecisionInput): DecisionCheck {
  const warnings: string[] = [];
  if (d.action === "reject" || d.action === "edit") return { allowed: true, warnings };

  if (d.verdict === "karantina") {
    return { allowed: false, reason: "Kandidat dikarantina karena pola buzzer. Tidak bisa ditayangkan.", warnings };
  }
  const hasNote = Boolean(d.note && d.note.trim().length >= 8);
  if (d.verdict === "tahan" && !hasNote) {
    return { allowed: false, reason: "Ada gate yang belum lolos. Tulis catatan alasan kalau tetap mau lanjut.", warnings };
  }
  if (d.regretRatioExceeded && !hasNote) {
    return { allowed: false, reason: "Keluhan nyesel/zonk di atas 35%. Tambahkan catatan editor.", warnings };
  }

  if (d.action === "approve" && d.mix.atCap) {
    return { allowed: false, reason: `Kategori sudah ${CATEGORY_MAX} barang. Pakai Displace untuk menggantikan satu barang.`, warnings };
  }
  if (d.action === "displace") {
    if (!d.displaced) return { allowed: false, reason: "Pilih barang yang mau digantikan.", warnings };
    if (d.displaced.category !== d.mix.category) return { allowed: false, reason: "Barang pengganti harus dari kategori yang sama.", warnings };
  }

  const projected = projectMix(d.mix, d.origin, d.action === "displace" ? d.displaced : null);
  if (!projected.withinBand) {
    const msg = `Mix jadi ${Math.round(projected.talentShare * 100)}% Talent / ${Math.round(projected.netizenShare * 100)}% Netizen, di luar target 60–70 / 30–40.`;
    if (!hasNote) return { allowed: false, reason: `${msg} Tambahkan catatan untuk override.`, warnings, projected };
    warnings.push(msg);
  }
  if (d.verdict === "tahan") warnings.push("Disetujui dengan override editor.");
  return { allowed: true, warnings, projected };
}

/** Default displacement suggestion: lowest-ranked item of the same origin bucket (keeps the mix). */
export function suggestDisplacement<T extends Pick<Product, "slug" | "origin">>(rankedCategory: readonly T[], origin: "talent" | "netizen"): T | null {
  const same = rankedCategory.filter((p) => p.origin.kind === origin);
  return same[same.length - 1] ?? rankedCategory[rankedCategory.length - 1] ?? null;
}
