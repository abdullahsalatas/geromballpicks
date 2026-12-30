"use client";

import { useState } from "react";
import type { ProductView } from "@/domains/catalog/view";
import { ImpressionList } from "@/components/product/impressions";
import { RankedRow } from "@/components/product/ranked-row";
import { track } from "@/lib/client/telemetry";
import { formatRupiah } from "@/lib/utils";
import { BUDGET_MAX, useBudget } from "./budget";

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
      <div className="card mb-6 flex items-center justify-between gap-4 rounded-lg p-bar md:px-4">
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
              className="chip"
            >
              {p.name}
            </button>
          ))}
        </div>
        <span className="hidden shrink-0 text-xs font-medium text-ink-2 lg:block">Diurutkan dari favorit pembaca</span>
      </div>

      <h2 className="mb-stack text-xl font-bold tracking-tight">
        Isi Locker {talentShort}
        <span className="ml-2 hidden text-base font-medium text-ink-2 md:inline">Alasan {talentShort} pakai tiap barang di bawah ini.</span>
      </h2>

      {shown.length > 0 ? (
        <ImpressionList className="flex flex-col gap-rows" talent={talentSlug}>
          {shown.map((p, i) => (
            <RankedRow key={p.slug} product={p} rank={i + 1} variant="locker" attr={{ ref: talentSlug, cat: p.category }} />
          ))}
        </ImpressionList>
      ) : (
        <div className="card flex flex-col items-start gap-3 rounded-md p-card">
          <p className="text-md text-ink-2">
            {unlimited ? `Belum ada barang ${talentShort} di kategori ini.` : `Belum ada barang ${talentShort} di bawah ${formatRupiah(budget)} untuk filter ini.`}
          </p>
          <div className="flex flex-wrap gap-2">
            {cat !== "semua" && (
              <button type="button" onClick={() => setCat("semua")} className="btn btn-ghost btn-md">
                Lihat semua kategori
              </button>
            )}
            {!unlimited && (
              <button type="button" onClick={() => setBudget(BUDGET_MAX)} className="btn btn-ghost btn-md">
                Hapus batas budget
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
