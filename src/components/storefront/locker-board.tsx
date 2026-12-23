"use client";

import { useState } from "react";
import type { ProductView } from "@/domains/catalog/view";
import { ImpressionList } from "@/components/product/impressions";
import { RankedRow } from "@/components/product/ranked-row";
import { track } from "@/lib/client/telemetry";
import { cn, formatRupiah } from "@/lib/utils";
import { useBudget } from "./budget";

/** Locker list: category filter (instant, no motion) + hero budget filter, ordered by reader favourites. */
export function LockerBoard({
  items,
  categories,
  talentSlug,
  talentShort,
}: {
  items: ProductView[];
  categories: { slug: string; name: string }[];
  talentSlug: string;
  talentShort: string;
}) {
  const [cat, setCat] = useState("semua");
  const { fits, budget, unlimited, setBudget } = useBudget();
  const shown = items.filter((p) => (cat === "semua" || p.category === cat) && fits(p.priceIdr));
  const pills = [{ slug: "semua", name: "Semua" }, ...categories];

  return (
    <>
      <div className="card mb-[26px] flex items-center justify-between gap-4 rounded-[20px] px-2.5 py-2.5 md:px-4">
        <div role="group" aria-label="Filter kategori" className="no-scrollbar flex gap-2 overflow-x-auto">
          {pills.map((p) => (
            <button
              key={p.slug}
              type="button"
              aria-pressed={cat === p.slug}
              onClick={() => {
                setCat(p.slug);
                track({ type: "filter_change", talent: talentSlug, category: p.slug });
              }}
              className={cn(
                "inline-flex min-h-9 shrink-0 cursor-pointer items-center rounded-full px-4 text-[13px] whitespace-nowrap [@media(pointer:coarse)]:min-h-11",
                cat === p.slug ? "bg-accent-bright font-bold text-accent-ink" : "bg-subtle font-semibold text-ink-2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
              )}
            >
              {p.name}
            </button>
          ))}
        </div>
        <span className="hidden shrink-0 text-[12px] font-medium text-ink-2 lg:block">Diurutkan dari favorit pembaca</span>
      </div>

      <h2 className="mb-3.5 text-[20px] font-bold tracking-[-0.02em] md:text-[24px]">
        Isi Locker {talentShort}
        <span className="ml-2 hidden text-[15px] font-medium text-ink-2 md:inline md:text-[17px]">Kenapa gue pake tiap barang di bawah ini.</span>
      </h2>

      {shown.length > 0 ? (
        <ImpressionList className="flex flex-col gap-2.5" talent={talentSlug}>
          {shown.map((p, i) => (
            <RankedRow key={p.slug} product={p} rank={i + 1} variant="locker" attr={{ ref: talentSlug, cat: p.category }} />
          ))}
        </ImpressionList>
      ) : (
        <div className="card flex flex-col items-start gap-3 rounded-[18px] p-5">
          <p className="text-[14px] text-ink-2">
            {unlimited ? `Belum ada barang ${talentShort} di kategori ini.` : `Belum ada barang ${talentShort} di bawah ${formatRupiah(budget)} untuk filter ini.`}
          </p>
          <div className="flex gap-2">
            {cat !== "semua" && (
              <button type="button" onClick={() => setCat("semua")} className="btn btn-ghost">
                Lihat semua kategori
              </button>
            )}
            {!unlimited && (
              <button type="button" onClick={() => setBudget(5_000_000)} className="btn btn-ghost">
                Hapus batas budget
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
