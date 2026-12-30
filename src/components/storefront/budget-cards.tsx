"use client";

import { BudgetCard } from "./budget";

/** Home hero Budget Slider (CLAUDE.md §1.7a). */
export function HeroBudgetCard({ prices, layout, className }: { prices: number[]; layout?: "stack" | "row"; className?: string }) {
  return (
    <BudgetCard
      prices={prices}
      label="Filter Budget"
      layout={layout}
      className={className}
      footer={(n, total, unlimited) =>
        unlimited ? `Semua ${total} barang masuk budget kamu` : n === 0 ? "Belum ada barang di budget ini, geser sedikit lagi" : `${n} barang masuk budget kamu`
      }
    />
  );
}

/** Top-of-locker Budget Slider (CLAUDE.md §1.7b). */
export function LockerBudgetCard({ prices, talentShort, talentSlug }: { prices: number[]; talentShort: string; talentSlug: string }) {
  return (
    <BudgetCard
      prices={prices}
      label="Filter Budget Locker"
      talent={talentSlug}
      className="min-h-[220px] md:min-h-[268px]"
      footer={(n, total, unlimited) => (unlimited ? `Semua ${total} barang ${talentShort} masuk budget kamu` : `${n} dari ${total} barang ${talentShort} masuk budget kamu`)}
    />
  );
}
