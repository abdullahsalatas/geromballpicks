"use client";

import Link from "next/link";
import type { ProductView } from "@/domains/catalog/view";
import { formatRupiah } from "@/lib/utils";
import type { BuyAttribution } from "@/components/product/buy-link";
import { ImpressionList } from "@/components/product/impressions";
import { RankedRow } from "@/components/product/ranked-row";
import { useBudget } from "./budget";

export interface DirectorySection {
  slug: string;
  name: string;
  tagline: string;
  items: ProductView[];
}

/** Beat 3 — unified ranked directory: top 3 per category that fit the hero budget, true ranks. */
export function RankedDirectory({ sections, perSection = 3, attr }: { sections: DirectorySection[]; perSection?: number; attr?: BuyAttribution }) {
  const { fits, budget, setBudget, unlimited } = useBudget();

  return (
    <div id="direktori" className="flex flex-col gap-[30px]">
      {sections.map((s) => {
        const shown = s.items.filter((p) => fits(p.priceIdr)).slice(0, perSection);
        const cheapest = Math.min(...s.items.map((p) => p.priceIdr));
        return (
          <section key={s.slug} id={s.slug} data-section aria-labelledby={`h-${s.slug}`} className="scroll-mt-24">
            <div className="mb-3.5 flex items-baseline justify-between gap-4">
              <h2 id={`h-${s.slug}`} className="text-[20px] font-bold tracking-[-0.02em]">
                {s.name}
                <span className="ml-2 hidden text-[15px] font-medium text-ink-2 md:inline">{s.tagline}</span>
              </h2>
              <Link href={`/c/${s.slug}`} className="link shrink-0 text-[13px]">
                Lihat semua ›
              </Link>
            </div>
            {shown.length > 0 ? (
              <ImpressionList className="flex flex-col gap-2.5" src={attr?.src}>
                {shown.map((p) => (
                  <RankedRow key={p.slug} product={p} rank={p.rank} attr={{ ...attr, cat: s.slug }} />
                ))}
              </ImpressionList>
            ) : (
              <div className="card flex flex-col items-start gap-3 rounded-[18px] p-5 md:flex-row md:items-center md:justify-between">
                <p className="text-[14px] text-ink-2">
                  Belum ada pilihan {s.name} di bawah {formatRupiah(budget)}. Yang paling hemat mulai {formatRupiah(cheapest)}.
                </p>
                {!unlimited && (
                  <button type="button" onClick={() => setBudget(Math.ceil(cheapest / 50_000) * 50_000)} className="btn btn-ghost">
                    Naikkan budget ke {formatRupiah(Math.ceil(cheapest / 50_000) * 50_000)}
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
